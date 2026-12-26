// Deploy as a separate MYSELF-only Apps Script. Never include in the public gallery.
function authorizeStats_() {
  const allowed = (PropertiesService.getScriptProperties().getProperty('STATS_ADMIN')||'').trim().toLowerCase();
  const visitor = Session.getActiveUser().getEmail().toLowerCase();
  if (!allowed || visitor!==allowed || Session.getEffectiveUser().getEmail().toLowerCase()!==allowed)
    throw Error('仅限管理员访问');
}
function doGet() {
  authorizeStats_();
  return HtmlService.createHtmlOutputFromFile('Dashboard').setTitle('LODA · 素材库统计')
    .addMetaTag('viewport','width=device-width, initial-scale=1');
}
function queryStats_(url, body, extraHeaders) {
  const response=UrlFetchApp.fetch(url,{
    method:'post',followRedirects:false,muteHttpExceptions:true,
    headers:Object.assign({Authorization:'Bearer '+ScriptApp.getOAuthToken()},extraHeaders),
    contentType:'application/json',payload:JSON.stringify(body)
  });
  if(response.getResponseCode()!==200)throw Error('数据暂不可用，请检查授权与免费配额');
  return JSON.parse(response.getContentText());
}
// Only the private script can resolve the UIDs present in an activity report.
// Select Google provider fields only. Never return a raw lookup response.
function googleProfiles_(ids) {
  const project='loda-province-agency-app';
  const endpoint='https://identitytoolkit.googleapis.com/v1/projects/'+project+
    '/accounts:lookup?fields=users(localId,disabled,providerUserInfo(providerId,displayName,email))';
  const result=new Map();
  for(let i=0;i<ids.length;i+=100){
    const localId=ids.slice(i,i+100);
    const page=queryStats_(endpoint,{localId},{'X-Goog-User-Project':project});
    for(const user of page.users||[]){
      if(user.disabled||!localId.includes(user.localId))continue;
      const g=(user.providerUserInfo||[]).find(item=>item.providerId==='google.com');
      if(!g)continue;
      const raw=String(g.displayName||'').normalize('NFKC').trim();
      const name=/[@\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(raw)?'':raw.slice(0,120);
      const email=String(g.email||'').trim();
      result.set(user.localId,{name,email:/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)?email:''});
    }
  }
  return result;
}
function maskEmail_(email){
  if(!email)return '';
  const [user,domain]=email.split('@');
  const chars=Array.from(user);
  return chars.slice(0,Math.max(0,Math.min(3,chars.length-1))).join('')+'***@'+domain;
}
function aliasKey_(today,period,alias){
  return ['agent-index-v1',today,period,alias[3]].join('/');
}
function readAgentEmail(period,alias){
  authorizeStats_();
  const today=dateKey_(Date.now());
  if(typeof period!=='string'||typeof alias!=='string'||!/^AG-[0-9A-F]{10}$/.test(alias))throw Error('无效的记录');
  range_(period,today);
  const index=CacheService.getUserCache().get(aliasKey_(today,period,alias));
  const uid=index&&JSON.parse(index)[alias];
  if(!uid)throw Error('报表已过期，请刷新后重试');
  const profile=googleProfiles_([uid]).get(uid);
  if(!profile||!profile.email)throw Error('邮箱暂不可用');
  return profile.email;
}
function getActivity_(range,period,today) {
  const collection='agencyDaily';
  const cap=1500;
  const from=Date.parse(range.startDate+'T00:00:00+07:00');
  const until=Date.parse(range.endDate+'T00:00:00+07:00')+dayMs_;
  function byTime(op,ms){return {fieldFilter:{field:{fieldPath:'at'},op,value:{timestampValue:new Date(ms).toISOString()}}}}
  const rows=queryStats_('https://firestore.googleapis.com/v1/projects/loda-province-agency-app/databases/(default)/documents:runQuery',
    {structuredQuery:{from:[{collectionId:collection}],limit:cap,
      select:{fields:[{fieldPath:'at'},{fieldPath:'downloads'}]},
      where:{compositeFilter:{op:'AND',filters:[byTime('GREATER_THAN_OR_EQUAL',from),byTime('LESS_THAN',until)]}}}});
  if(!Array.isArray(rows)||rows.length>=cap||rows.some(r=>r.error))throw Error('暂时无法读取完整排行');
  const ids=new Map();
  const records=activity_(range,rows.filter(r=>r.document).map(({document:d})=>{
    const uid=d.name.split('/').pop().replace(/-[0-9]+$/,'');
    const alias='AG-'+Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,'agency-stats-v1:'+uid)
      .slice(0,5).map(b=>(b&255).toString(16).padStart(2,'0')).join('').toUpperCase();
    if(ids.has(alias)&&ids.get(alias)!==uid)throw Error('代理代号冲突');
    ids.set(alias,uid);
    return {alias,at:d.fields.at.timestampValue,downloads:d.fields.downloads.integerValue};
  }));
  let profiles;
  try{
    profiles=googleProfiles_(records.map(row=>ids.get(row.alias)));
  }catch{
    return {agents:records,profilesUnavailable:true};
  }
  // Group the short-lived server-side index by prefix to stay within cache limits.
  const buckets=new Map();
  for(const row of records){
    const uid=ids.get(row.alias),profile=profiles.get(uid);
    if(!profile)continue;
    row.name=profile.name;
    row.maskedEmail=maskEmail_(profile.email);
    if(!row.maskedEmail)continue;
    const key=aliasKey_(today,period,row.alias);
    if(!buckets.has(key))buckets.set(key,{});
    buckets.get(key)[row.alias]=uid;
  }
  const cache=CacheService.getUserCache();
  for(const [key,entries] of buckets)cache.put(key,JSON.stringify(entries),4200);
  return {agents:records};
}
function readStats(period,section) {
  authorizeStats_();
  if(typeof period!=='string'||!['overview','popular','agents'].includes(section))throw Error('未知报表');
  const now=Date.now(),today=dateKey_(now),range=range_(period,today);
  const key=[section==='agents'?'stats-v2':'stats-v1',today,period,section].join('/');
  const cache=CacheService.getUserCache();
  const cached=cache.get(key);
  if(cached)return JSON.parse(cached);
  const lock=LockService.getUserLock();
  if(!lock.tryLock(3000))throw Error('正在更新，请稍后再试');
  try{
    const second=cache.get(key);
    if(second)return JSON.parse(second);
    const props=PropertiesService.getScriptProperties();
    // Fail closed when cached results expire. Bound reads even under frequent refresh.
    const budgetKey='BUDGET_'+(section==='agents'?'activity':'reports');
    const usage=JSON.parse(props.getProperty(budgetKey)||'{}');
    const count=usage.today===today?usage.count:0;
    if(count>=(section==='agents'?8:80))throw Error('今日查询次数已达上限');
    props.setProperty(budgetKey,JSON.stringify({today,count:count+1}));
    const out={today,asOf:now,section,period};
    const ga=kind=>AnalyticsData.Properties.runReport(gaQuery_(range,kind),'properties/571203934');
    if(section==='overview')Object.assign(out,overview_(range,ga('daily'),ga('totals')));
    if(section==='popular'){
      const report=ga('popular');
      const index=checkedRows_(report).length?JSON.parse(UrlFetchApp.fetch('https://l-xi4nggg.github.io/LodaProvinceAgencyAPP/v2/public-items.json',{followRedirects:false}).getContentText()):{};
      const ranking=ranking_(report,index);
      out.items=['poster','set','video','guide'].flatMap(t=>ranking.filter(x=>x.type===t).slice(0,10));
    }
    if(section==='agents')Object.assign(out,getActivity_(range,period,today));
    const json=JSON.stringify(out);
    if(Utilities.newBlob(json).getBytes().length<96000)cache.put(key,json,out.profilesUnavailable?300:section==='agents'?3600:900);
    return out;
  }finally{lock.releaseLock()}
}
