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
function queryStats_(url, body) {
  const response=UrlFetchApp.fetch(url,{
    method:'post',followRedirects:false,muteHttpExceptions:true,
    headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()},
    contentType:'application/json',payload:JSON.stringify(body)
  });
  if(response.getResponseCode()!==200)throw Error('数据暂不可用，请检查授权与免费配额');
  return JSON.parse(response.getContentText());
}
function getActivity_(range) {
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
  return activity_(range,rows.filter(r=>r.document).map(({document:d})=>{
    const uid=d.name.split('/').pop().replace(/-[0-9]+$/,'');
    const alias='AG-'+Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,'agency-stats-v1:'+uid)
      .slice(0,5).map(b=>(b&255).toString(16).padStart(2,'0')).join('').toUpperCase();
    return {alias,at:d.fields.at.timestampValue,downloads:d.fields.downloads.integerValue};
  }));
}
function readStats(period,section) {
  authorizeStats_();
  if(!['overview','popular','agents'].includes(section))throw Error('未知报表');
  const now=Date.now(),today=dateKey_(now),range=range_(period,today);
  const key=['stats-v1',today,period,section].join('/');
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
    if(section==='agents')out.agents=getActivity_(range);
    const json=JSON.stringify(out);
    if(Utilities.newBlob(json).getBytes().length<96000)cache.put(key,json,section==='agents'?3600:900);
    return out;
  }finally{lock.releaseLock()}
}
