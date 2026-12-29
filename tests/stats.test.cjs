'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),os=require('node:os');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const {range_,dateKey_,overview_,gaQuery_,ranking_,activity_}=require('../stats/Reports.gs');
const {report,recorder}=require('../site/v2/usage.js');
const {snapshot,createServer}=require('../scripts/preview-stats.cjs');
const build=require('../scripts/stats-build.cjs');
const sample={asOf:'2026-05-01',accounts:2,days:[['2026-04-30',9,15,58,4,8,null],['2026-05-01',8,10,36,3,7,1]],all:[12,25,94,6,15,1]};
function ga(...records){
  return {rows:records.map(([count,people,...keys])=>({
    dimensionValues:keys.map(value=>({value})),metricValues:[count,people].map(n=>({value:String(n)}))
  })),rowCount:records.length};
}
test('Date ranges follow Cambodia midnight and distinguish missing days, zeroes and deduplicated totals',()=>{
  assert.equal(dateKey_(Date.parse('2026-04-30T16:59:59Z')),'2026-04-30');
  assert.equal(dateKey_(Date.parse('2026-04-30T17:00:00Z')),'2026-05-01');
  const range=range_('week',sample.asOf);
  assert.equal(range.startDate,'2026-04-25');
  assert.equal(range_('month','2026-01-05').startDate,'2025-12-07');
  assert.throws(()=>range_('__proto__',sample.asOf));
  const stats=snapshot('week','overview',sample,{});
  assert.equal(stats.days[0].visitors,undefined);
  assert.equal(stats.totals.visitors,12);
  assert.equal(stats.totals.downloaders,6);
  assert.equal(snapshot('yesterday','overview',sample,{}).totals.logins,null);
  assert.equal(snapshot('today','overview',sample,{}).totals.logins,1);
  assert.equal(snapshot('month','popular',sample,{}).items.length,0);
});
test('GA uses event counts for actions, period total users for people and only explicit login events',()=>{
  const r=range_('week','2026-05-01');
  assert.deepEqual(gaQuery_(r,'daily').dimensions.map(d=>d.name),['date','eventName']);
  assert.equal(gaQuery_(r,'popular').dimensions[0].name,'customEvent:material_key');
  assert.ok(!JSON.stringify(gaQuery_(r,'totals')).includes('file_download'));
  const daily=ga([30,9,'20260430','page_view'],[29,7,'20260501','page_view'],[5,2,'20260501','asset_download']);
  const total=ga([59,10,'page_view'],[22,10,'session_start'],[5,2,'asset_download'],[3,1,'library_login']);
  const z=overview_(r,daily,total);
  assert.equal(z.days.at(-2).downloads,0);
  assert.equal(z.days.at(-2).logins,null);
  assert.deepEqual(z.totals,{date:null,visitors:10,visits:22,views:59,downloaders:2,downloads:5,logins:1});
  assert.throws(()=>overview_(r,daily,{...total,rowCount:1000}));
  assert.throws(()=>overview_(r,daily,{...total,metadata:{dataLossFromOtherRow:true}}));
});
test('Batch and partial-set rankings collapse duplicate item codes without including users, free text or profile data',()=>{
  const actual=[];
  const entries=['set','set','branch','copy','poster','video','guide','video'].map((type,i)=>({a:{type,id:['E5-01','E5-01','BR-5','copy1','S62','V124','Clip 18','@malicious'][i],email:'private',text:'private'}}));
  report(entries,(event,d)=>{assert.equal(event,'library_download_item');actual.push(d)});
  assert.deepEqual(actual,['set:E5-01','poster:S62','video:V124','guide:Clip 18'].map(material_key=>({material_key})));
  const catalog=require('../scripts/stats-catalog.cjs')(path.join(root,'site'),JSON.parse(read('site/data.js').trim().slice(14,-1)));
  assert.ok(Object.values(catalog).every(r=>['set','poster','video','guide'].includes(r.type)&&Object.keys(r).length===4));
  assert.deepEqual(ranking_(ga([15,5,'poster:S62'],[10,6,'set:E3-01'],[10,9,'set:E5-01'],[10,9,'poster:AF55'],[100,9,'(not set)'],[4,2,'__proto__']),catalog).map(r=>r.id),['E3-01','S62']);
});
test('Activity defaults on after sign-in, rotates daily, remembers per-account opt-out and stops on quota',async()=>{
  const docs=new Map(),pref=new Map();
  let who='A',now=Date.parse('2026-04-30T16:59:59Z'),calls=0,fail=false;
  const sdk={doc:(db,collection,id)=>{assert.equal(collection,'agencyDaily');return id},serverTimestamp:()=>now,
    async runTransaction(db,run){calls++;if(fail)throw Error('quota');return run({
      get:key=>({data:()=>docs.get(key)}),set:(key,data)=>docs.set(key,data)
    })}};
  const storage={getItem:k=>pref.get(k),setItem:(k,v)=>pref.set(k,v),removeItem:k=>pref.delete(k)};
  const usage=recorder(sdk,{},()=>who,storage,()=>now);
  assert.equal(usage.enabled(),true);
  await usage.mark(who);await usage.mark(who,1);await usage.mark(who,1);
  assert.equal(calls,3);assert.equal(docs.size,1);assert.equal([...docs.values()][0].downloads,2);
  assert.deepEqual(Object.keys([...docs.values()][0]).sort(),['at','day','downloads']);
  now+=1000;await usage.mark(who);await usage.mark(who);assert.equal(calls,4);assert.equal(docs.size,2);
  usage.choose(false);await usage.mark('A',1);assert.equal(calls,4);
  const next=recorder(sdk,{},()=>who,storage,()=>now);
  assert.equal(next.enabled(),false);await next.mark(who);assert.equal(calls,4);
  who='B';assert.equal(next.enabled(),true);await next.mark('A',1);assert.equal(calls,4);
  await next.mark(who,1);assert.equal(calls,5);
  who='A';assert.equal(next.enabled(),false);next.choose(true);await next.mark('A');await next.mark('A',1);
  assert.equal(calls,7);assert.equal(usage.enabled(),true);
  fail=true;await usage.mark('A',1);await usage.mark('A',1);assert.equal(calls,8);
  who=null;assert.equal(usage.enabled(),false);assert.equal(usage.choose(true),false);
  await usage.mark(null);await usage.mark('A',1);assert.equal(calls,8);
});
test('Turning off while the activity transaction is reading prevents a queued write',async()=>{
  const settings=new Map(),storage={getItem:k=>settings.get(k),setItem:(k,v)=>settings.set(k,v)};
  let release,writes=0;
  const f={doc:()=>({}),runTransaction:(_,fn)=>fn({get:()=>new Promise(r=>{release=r}),set:()=>writes++})};
  const usage=recorder(f,{},()=>'A',storage);
  const pending=usage.mark('A',1);await Promise.resolve();usage.choose(false);
  release({data:()=>null});await pending;assert.equal(writes,0);
  assert.equal(recorder(f,{},()=>'A',{getItem(){throw Error('blocked')}}).enabled(),false);
});
test('Agent totals use one latest document per account per day and no identifying credentials',()=>{
  const range=range_('week','2026-05-01');
  const rows=['2026-04-30T16:45:00Z','2026-04-30T16:55:00Z','2026-04-30T17:02:00Z','2026-05-02T10:00:00Z']
    .map((at,i)=>({alias:'AG-123456ACDE',at,downloads:i+1,uid:'not for the report'}));
  assert.deepEqual(activity_(range,rows),[{alias:'AG-123456ACDE',active:2,last:'2026-05-01 00:02',downloads:5}]);
  const rules=read('firebase/firestore.rules').split('match /users/')[0];
  for(const snippet of ['ownSlot()','request.auth.uid','request.time','day() % 30','previous + 1','allow list, delete: if false'])assert.ok(rules.includes(snippet));
});
test('Private script rejects missing admins and non-owners before querying or reading cached data',()=>{
  const manifest=JSON.parse(read('stats/appsscript.json'));
  assert.deepEqual(manifest.webapp,{access:'MYSELF',executeAs:'USER_DEPLOYING'});
  let admin='',user='me@example.test',owner=user;
  const getEmail=()=>user;
  const ctx={PropertiesService:{getScriptProperties:()=>({getProperty:()=>admin})},
    Session:{getActiveUser:()=>({getEmail}),getEffectiveUser:()=>({getEmail:()=>owner})},
    HtmlService:{createHtmlOutputFromFile:()=>({setTitle(){return this},addMetaTag(){return 'ok'}})}};
  vm.runInNewContext(read('stats/Reports.gs')+'\n'+read('stats/Server.gs'),ctx);
  assert.throws(()=>ctx.doGet(),/管理员/);
  assert.throws(()=>ctx.readAgentEmail('week','AG-123456ACDE'),/管理员/);
  admin=user;user='other@example.test';
  assert.throws(()=>ctx.readAgentEmail('week','AG-123456ACDE'),/管理员/);
  for(const s of ['overview','popular','agents'])assert.throws(()=>ctx.readStats('week',s),/管理员/);
  user=admin;owner='another@example.test';assert.throws(()=>ctx.doGet(),/管理员/);
  assert.throws(()=>ctx.readAgentEmail('week','AG-123456ACDE'),/管理员/);
  owner=admin;assert.equal(ctx.doGet(),'ok');assert.throws(()=>ctx.readStats('bad','overview'),/日期/);
  const prod=build();
  assert.match(prod,/const preview=false/);
  assert.doesNotMatch(prod,/stats-snapshot\.json|STATS_ADMIN|@example\.test/);
  new vm.Script(read('stats/dashboard.js'));
});
test('Production reads the fixed GA4 property and activity collection, never returns a raw UID, and caches server queries',()=>{
  const admin='admin@example.test',identity=()=>({getEmail:()=>admin});
  const props=new Map([['STATS_ADMIN',admin]]),cache=new Map(),calls=[],lookups=[];
  const today=dateKey_(Date.now());
  const ctx={
    Session:{getActiveUser:identity,getEffectiveUser:identity},
    PropertiesService:{getScriptProperties:()=>({getProperty:key=>props.get(key),setProperty:(k,v)=>props.set(k,v)})},
    CacheService:{getUserCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v)})},
    LockService:{getUserLock:()=>({tryLock:()=>true,releaseLock(){}})},
    Utilities:{newBlob:s=>({getBytes:()=>Buffer.from(s)}),DigestAlgorithm:{SHA_256:1},computeDigest:()=>[2,3,-1,5,8]},
    ScriptApp:{getOAuthToken:()=>''},
    AnalyticsData:{Properties:{runReport:(req,property)=>{
      assert.equal(property,'properties/571203934');
      const dim=req.dimensions[0].name;calls.push(dim);
      if(dim==='date')return ga([6,3,today.replaceAll('-',''),'page_view']);
      if(dim==='eventName')return ga([6,3,'page_view'],[1,1,'asset_download']);
      return ga([3,2,'poster:S62']);
    }}},
    UrlFetchApp:{fetch:(url,params)=>{
      if(url.startsWith('https://identitytoolkit.googleapis.com/v1/projects/loda-province-agency-app/accounts:lookup?fields=')){
        lookups.push(JSON.parse(params.payload).localId);
        assert.equal(params.followRedirects,false);
        assert.equal(params.headers['X-Goog-User-Project'],'loda-province-agency-app');
        return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({users:[
          {localId:'private-uid',providerUserInfo:[
            {providerId:'password',displayName:'wrong identity',email:'unrelated@example.test'},
            {providerId:'google.com',displayName:'សុខ',email:'agent123@example.test'}]}
        ]})};
      }
      if(url.endsWith('/v2/public-items.json')){
        assert.equal(params.headers,undefined);
        return {getContentText:()=>JSON.stringify({'poster:S62':{id:'S62',type:'poster',title:'Example'}})};
      }
      assert.ok(url.startsWith('https://firestore.googleapis.com/v1/projects/loda-province-agency-app/'));
      assert.equal(JSON.parse(params.payload).structuredQuery.from[0].collectionId,'agencyDaily');
      return {getResponseCode:()=>200,getContentText:()=>JSON.stringify([{document:{name:'agencyDaily/private-uid-19',
        fields:{at:{timestampValue:new Date().toISOString()},downloads:{integerValue:'2'}}}}])};
    }}
  };
  vm.runInNewContext(read('stats/Reports.gs')+'\n'+read('stats/Server.gs'),ctx);
  assert.equal(ctx.readStats('today','overview').totals.visitors,3);
  assert.equal(ctx.readStats('today','overview').totals.downloaders,1);
  assert.equal(ctx.readStats('today','popular').items[0].id,'S62');
  const result=ctx.readStats('today','agents');
  assert.equal(result.agents[0].downloads,2);
  assert.equal(result.agents[0].name,'សុខ');
  assert.equal(result.agents[0].maskedEmail,'age***@example.test');
  assert.doesNotMatch(JSON.stringify(result),/private-uid|agent123|unrelated|wrong identity/);
  assert.equal(ctx.readStats('today','agents').agents[0].name,'សុខ');
  const alias=result.agents[0].alias;
  assert.throws(()=>ctx.readAgentEmail('week',alias),/过期/);
  assert.throws(()=>ctx.readAgentEmail('today','private-uid'),/无效/);
  assert.throws(()=>ctx.readAgentEmail('today','AG-9876543210'),/过期/);
  assert.throws(()=>ctx.readAgentEmail('__proto__',alias),/日期/);
  assert.equal(lookups.length,1);
  assert.equal(ctx.readAgentEmail('today',alias),'agent123@example.test');
  assert.deepEqual(lookups,[['private-uid'],['private-uid']]);
  assert.ok(![...cache.values()].join('').includes('agent123@example.test'));
  assert.deepEqual(calls,['date','eventName','customEvent:material_key']);
  props.set('STATS_ADMIN','');
  assert.throws(()=>ctx.readAgentEmail('today',alias),/管理员/);
  assert.throws(()=>ctx.readStats('today','agents'),/管理员/);
});
test('Google provider lookup limits results to active IDs and never presents an email as the nickname',()=>{
  const batches=[];
  const ctx={ScriptApp:{getOAuthToken:()=>''},UrlFetchApp:{fetch:(_,p)=>{
    const ids=JSON.parse(p.payload).localId;
    batches.push(ids.length);
    return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({users:[
      {localId:'0',providerUserInfo:[{providerId:'google.com',displayName:'me@domain.test',email:'me@domain.test'}]},
      {localId:'1',disabled:true,providerUserInfo:[{providerId:'google.com',displayName:'not available'}]},
      {localId:'2',providerUserInfo:[{providerId:'password',email:'hidden@domain.test'}]},
      {localId:'other',providerUserInfo:[{providerId:'google.com',displayName:'unexpected'}]}
    ]})};
  }}};
  vm.runInNewContext(read('stats/Reports.gs')+'\n'+read('stats/Server.gs'),ctx);
  const profiles=ctx.googleProfiles_(Array.from({length:204},(_,i)=>String(i)));
  assert.deepEqual(batches,[100,100,4]);
  assert.equal(profiles.size,1);
  assert.equal(profiles.get('0').name,'');
  assert.equal(ctx.maskEmail_('x@domain.test'),'***@domain.test');
  assert.equal(ctx.maskEmail_('ab@domain.test'),'a***@domain.test');
  assert.equal(ctx.maskEmail_('abc@domain.test'),'ab***@domain.test');
  assert.equal(ctx.maskEmail_(''),'');
});
test('If the provider is unavailable, stats still work without identity fields or disclosure',()=>{
  const ctx={ScriptApp:{getOAuthToken:()=>''},Utilities:{DigestAlgorithm:{SHA_256:1},computeDigest:()=>[1,2,3,4,5]},
    UrlFetchApp:{fetch:url=>url.includes('firestore.googleapis.com')?
      {getResponseCode:()=>200,getContentText:()=>JSON.stringify([{document:{name:'agencyDaily/demo-uid-1',
         fields:{at:{timestampValue:'2026-05-01T10:00:00Z'},downloads:{integerValue:'4'}}}}])}:
      {getResponseCode:()=>403}}};
  vm.runInNewContext(read('stats/Reports.gs')+'\n'+read('stats/Server.gs'),ctx);
  const result=ctx.getActivity_(range_('week','2026-05-01'),'week','2026-05-01');
  assert.equal(result.profilesUnavailable,true);
  assert.equal(result.agents[0].downloads,4);
  assert.doesNotMatch(JSON.stringify(result),/demo-uid|maskedEmail|name/);
});
test('Preview checks the browser session server-side, protects media, rejects cross-site actions and expires',async t=>{
  const grants=fs.mkdtempSync(path.join(os.tmpdir(),'loda-grant-'));
  const listener=require('node:net').createServer();
  await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));
  const {port}=listener.address();
  await new Promise(resolve=>listener.close(resolve));
  let now=100000;
  const srv=createServer({source:sample,port,grants,clock:()=>now});
  await new Promise(resolve=>srv.listen(port,'127.0.0.1',resolve));
  t.after(()=>{srv.closeAllConnections();srv.close();fs.rmSync(grants,{recursive:true,force:true})});
  const url='http://127.0.0.1:'+port;
  const first=await fetch(url);
  const getCookie=res=>res.headers.get('set-cookie').split(';')[0];
  const pairing=getCookie(first),text=await first.text();
  const code=text.match(/<strong>([A-F0-9]{10})<\/strong>/)[1];
  const report='/report?period=week&section=overview';
  for(const q of [report,'/report?section=agents','/media/content/thumbs/S62.webp','/.local/stats-snapshot.json'])
    assert.equal((await fetch(url+q,{headers:{cookie:pairing}})).status,403);
  const pair=(origin=url)=>fetch(url+'/pair',{method:'POST',headers:{cookie:pairing,origin,'x-stats':'local'}});
  assert.equal((await pair()).status,202);
  fs.writeFileSync(path.join(grants,'stats-approve-'+code),'');
  assert.equal((await pair('https://example.test')).status,403);
  const permitted=await pair(),cookie=getCookie(permitted);
  assert.equal(permitted.status,204);assert.notEqual(cookie,pairing);
  assert.equal((await pair()).status,403);
  const request=q=>fetch(url+q,{headers:{cookie}});
  assert.equal((await (await request(report)).json()).totals.visitors,12);
  assert.equal((await request('/.local/stats-snapshot.json')).status,404);
  now+=8*3600000;
  assert.equal((await request(report)).status,403);
});
