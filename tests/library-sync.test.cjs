'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const Guest=require('../site/v2/guest.js'),State=require('../site/v2/state.js');
const root=path.resolve(__dirname,'..');
const source=name=>fs.readFileSync(path.join(root,name),'utf8');
const set={id:'FB01',lang:'km',type:'set',files:['a','b','c'].map(key=>({key,hash:key.repeat(32)}))};
const guide={id:'V85',type:'guide',lang:'zh',files:[{key:'main',hash:'d'.repeat(32)}]};
const pin={id:'BR-35',type:'branch',lang:'km',files:[]};
const guard=State.schema([set,guide,pin],Guest.fileKey);
const build=cache=>State.create(guard,Guest,cache);
const tick=Date.now()-40000;
function remoteStore(){
  let t=0;
  const docs=new Map();
  return {
    docs,
    async read(cursor){
      return [...docs.values()].filter(x=>!cursor||x.cursor[0]>cursor[0]).sort((a,b)=>a.cursor[0]-b.cursor[0]).slice(0,32);
    },
    async commit(parts,g,active){
      assert.ok(active());assert.ok(parts.length<=8);
      return parts.map(([id,entries])=>{
        const rows=State.combine(g.decode(id,docs.get(id)?.data),entries);
        docs.set(id,{id,data:{v:1,payload:State.encode(rows)},cursor:[++t,0,id]});
        return rows;
      });
    }
  };
}
const sync=(device,remote)=>device.sync(remote,()=>true,()=>{});
function guest(){
  const d=Guest.initial();Guest.visit(d,tick);
  d.favorite.push(set.id);d.published.push(guide.id);d.pin=pin.id;
  d.played[guide.id]=17;d.seen[set.id]=set.files.map(x=>x.hash).join('.');
  d.copied[set.id]=d.seen[set.id];
  Guest.record(d,[{a:set,index:0},{a:set,index:2}],true);
  State.trackGuest(d,new Map(),tick);
  return d;
}
test('Guest data stays separate until opt in. Repeat merge, undo and removal survive another device',async()=>{
  const a=build(),b=build(),remote=remoteStore(),d=guest(),original=structuredClone(d);
  await sync(a,remote);assert.equal(remote.docs.size,0);assert.equal(a.view().favorite.length,0);
  assert.equal(a.mergeGuest(d),8);assert.equal(a.mergeGuest(d),0);
  await sync(a,remote);await sync(b,remote);
  const x=b.view();
  for(const key of ['favorite','published','played','seen','copied','pin','downloads'])assert.deepEqual(x[key],d[key]);
  assert.equal(Guest.saved(x,set,1),false);assert.equal(Guest.saved(x,set,2),true);
  x.favorite=[];x.pin='';Guest.undo(x,set,0);
  b.capture(x,tick+10);await sync(b,remote);await sync(a,remote);
  assert.equal(a.mergeGuest(d),0);
  const y=a.view();assert.deepEqual(y.favorite,[]);assert.equal(y.pin,'');assert.equal(Guest.saved(y,set,0),false);
  assert.deepEqual(original,d);
});
test('Opening Google sign-in with a restored session offers guest merge, silent session recovery does not',()=>{
  const script=source('site/v2/app.js');
  const switchAccount=script.slice(script.indexOf('function switchAccount('),script.indexOf('async function signOut('));
  const noop=()=>{};
  for(const [popup,connect,records,expected] of [[true,false,true,'prompt'],[false,true,true,'prompt'],
    [false,false,true,'silent'],[false,true,false,'account'],[false,false,true,'welcome']]){
    let result='silent',refreshed=false;
    const ui={loginRequested:popup,epoch:0,guestPref:null,detail:null,search:{value:''},lesson:{hidden:true},
      locale:{lang:'km',valid:()=>false},theme:'light',params:new URLSearchParams(),
      el:{querySelector:s=>connect&&s==='[data-do="google"]'?{}:null},
      mode:expected==='welcome'?'welcome':'',welcome:()=>{result='welcome'},
      close:()=>{ui.mode=''},clear:noop,refreshArrivals:()=>{refreshed=true},header:noop,render:noop,metric:noop,
      hasGuestData:()=>records,askMerge:()=>{result='prompt'},account:()=>{result='account'}};
    vm.runInNewContext(switchAccount+'\nswitchAccount({name:"Test"},{});',ui);
    assert.equal(refreshed,true);
    assert.equal(result,expected);
  }
});
test('Lite adapter scopes and bounds reads, uses both cursor values, and skips a replayed write',async()=>{
  const {Cloud}=harness();
  let path,query;const documents=new Map(),writes=[];
  const f={
    collection:(_,...parts)=>{path=parts.join('/');return path},
    doc:(base,key)=>base+'/'+key,orderBy:k=>k,documentId:()=>'__name__',
    Timestamp:class{constructor(s,n){this.seconds=s;this.nanoseconds=n}},
    startAfter:(time,key)=>[time.seconds,time.nanoseconds,key],limit:n=>n,
    query:(...args)=>{query=args;return args},
    getDocs:async()=>({docs:[...documents].map(([key,data])=>({id:key.split('/').pop(),data:()=>data}))}),
    serverTimestamp:()=>({seconds:99,nanoseconds:1}),
    runTransaction:async(_,fn)=>fn({get:ref=>({data:()=>documents.get(ref)}),set:(ref,d)=>{documents.set(ref,d);writes.push(ref)}})
  };
  const r=Cloud.connection(f,{},'A');
  const edits=new Map([['pin',[tick,'a'.repeat(16),pin.id]]]),id=State.shard('pin');
  await r.commit([[id,edits]],guard,()=>true);
  assert.deepEqual(writes,['users/A/state/'+id]);
  const page=await r.read([99,0,id]);
  assert.deepEqual([...page[0].cursor],[99,1,id]);
  assert.deepEqual(query,['users/A/state','at','__name__',[99,0,id],32]);
  await r.commit([[id,edits]],guard,()=>true);
  assert.equal(writes.length,1);
  await assert.rejects(r.commit([[id,edits]],guard,()=>false));
});
test('Newer favorites and removals are visible from the local cache without refreshing or replacing other state',()=>{
  const a=build(),b=build(),d=a.view(),other=b.view();
  d.favorite=[set.id];d.published=[set.id];a.capture(d,tick);
  other.favorite=[guide.id];b.capture(other,tick+1);
  const orig=a.snapshot();
  assert.ok(b.refreshFavorites(orig));
  const merged=b.view();
  assert.deepEqual(merged.favorite,[guide.id,set.id]);
  assert.equal(merged.edits['favorite:'+set.id][0],tick);
  assert.deepEqual(merged.published,[]);
  assert.ok(b.pending);
  merged.favorite=[guide.id];b.capture(merged,tick+2);
  assert.ok(a.refreshFavorites(b.snapshot()));
  assert.deepEqual(a.view().favorite,[guide.id]);
  assert.deepEqual(a.view().published,[set.id]);
  assert.equal(b.refreshFavorites(orig),false);
  assert.equal(b.refreshFavorites(null),false);
  assert.deepEqual(b.view().favorite,[guide.id]);
});
test('Concurrent tab cache writes preserve newer unacknowledged operations',()=>{
  const {Cloud}=harness();
  const fresh={rows:[['pin',[tick+1,'a'.repeat(16),null]]],dirty:['pin']};
  const stale={rows:[['pin',[tick,'b'.repeat(16),pin.id]]],dirty:[]};
  const saved=Cloud.reconcile(fresh,stale);
  assert.equal(saved.rows[0][1][2],null);
  assert.equal(saved.dirty.length,1);
  assert.equal(Cloud.reconcile(saved,{...fresh,dirty:[]}).dirty.length,0);
});
test('Concurrent devices preserve newer edits, language and file versions',async()=>{
  const a=build(),b=build(),remote=remoteStore(),first=guest();
  first.language='zh';first.theme='dark';
  a.capture(first,tick+100);await sync(a,remote);await sync(b,remote);
  const v=b.view(),w=a.view();
  assert.equal(v.language,'zh');assert.equal(v.theme,'dark');assert.equal(v.lastVisit,tick);
  v.played.V85='end';w.played.V85=28;
  v.theme='light';w.language='km';
  const newer=structuredClone(set);newer.files[0].hash='f'.repeat(32);
  Guest.record(w,[{a:newer,index:0}]);assert.ok(Guest.updated(v,newer));
  b.capture(v,tick+300);a.capture(w,tick+200);
  await sync(b,remote);await sync(a,remote);await sync(b,remote);
  const data=b.view();assert.equal(data.theme,'light');assert.equal(data.language,'km');
  assert.equal(data.played.V85,'end');assert.ok(Guest.saved(data,newer,0));
  Guest.undo(data,newer,0);assert.ok(Guest.saved(data,set,0));
  assert.equal(a.pending,false);assert.equal(b.pending,false);
});
test('An offline outbox survives reload. A late response cannot acknowledge a more recent edit',async()=>{
  const a=build(),remote=remoteStore();a.mergeGuest(guest());
  await assert.rejects(sync(a,{read:async()=>{throw Error('offline')}}));
  const b=build(a.snapshot());
  const commit=remote.commit;
  remote.commit=async(...args)=>{const d=b.view();d.pin='';b.capture(d,tick+555);return commit(...args)};
  await sync(b,remote);assert.ok(b.pending);assert.equal(b.view().pin,'');
  remote.commit=commit;await sync(b,remote);assert.equal(b.pending,false);
  const other=build();await sync(other,remote);assert.equal(other.view().pin,'');
});
test('Cursor paging pulls changes after 32 records and batches writes into bounded transactions',async()=>{
  const rows=Array.from({length:3000},(_,n)=>({id:'Test-'+n,files:[]}));
  const g=State.schema(rows,Guest.fileKey);
  const a=State.create(g,Guest),b=State.create(g,Guest),remote=remoteStore();
  const d=a.view();d.favorite=rows.map(a=>a.id);a.capture(d,tick);
  await sync(a,remote);assert.equal(remote.docs.size,64);
  await sync(b,remote);assert.equal(b.view().favorite.length,3000);
  assert.equal(b.snapshot().cursor[0],64);assert.equal((await remote.read(b.snapshot().cursor)).length,0);
  const before=b.snapshot();await sync(b,remote);assert.deepEqual(before,b.snapshot());
});
test('Unexpected remote values cannot become markup, preferences or download records',()=>{
  for(const [k,v] of [['theme','<img>'],['language','fr'],['played:V85',-12],['downloads:bad',{}],['other',42]]){
    const payload=State.encode([[k,[tick,'0'.repeat(16),v]]]);
    assert.throws(()=>guard.decode(State.shard(k),{v:1,payload}));
  }
  assert.equal(guard.known('pin','<img>'),false);
  assert.equal(guard.known('favorite:__proto__',true),false);
  assert.throws(()=>guard.decode('v1-00',{v:1,payload:'x'.repeat(65537)}));
});
function harness(){
  let uid,listener,result,network=remoteStore(),time=0;
  const status=[],swaps=[],jobs=new Map(),cache=new Map();
  const sdk={watch:cb=>{listener=cb;cb(null)},current:()=>uid,connection:()=>network,
    logout:async()=>{uid=null;await listener(null)}};
  const js={LibraryState:State,localStorage:{setItem(){},removeItem(){},getItem(){return null}},navigator:{onLine:true},
    setTimeout:(fn,ms)=>{jobs.set(++time,{fn,ms});return time},clearTimeout:id=>jobs.delete(id)};
  const Cloud=vm.runInNewContext(source('site/v2/cloud.js')+'\nLibraryCloud',js);
  const api=Cloud.open({guest:Guest,guard,connect:async()=>sdk,
    cache:async(id,d)=>{if(d)cache.set(id,d);return cache.get(id)},
    swap:(p,d)=>{swaps.push(p?.name);result=d},update:d=>result=d,status:s=>status.push(s)});
  return {Cloud,api,status,swaps,jobs,cache,view:()=>result,
    async login(name,remote=remoteStore()){await api.prepare();uid=name;network=remote;await listener({uid,displayName:name})}};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('Sign out cancels queues. A delayed user A response never appears in user B',async()=>{
  const h=harness(),r=remoteStore(),a=build();a.mergeGuest(guest());await sync(a,r);
  let resolve;await h.login('A',{read:()=>new Promise(fn=>resolve=fn)});
  await h.api.logout();assert.equal(h.view(),undefined);assert.equal(h.jobs.size,0);
  await h.login('B');await flush();resolve(await r.read());await flush();
  assert.deepEqual(h.view().favorite,[]);assert.deepEqual(h.swaps,['A',undefined,'B']);
  assert.equal(h.view().pin,'');await h.api.logout();assert.equal(h.jobs.size,0);
});
test('Free quota and offline failures back off. Guests have no automatic Firebase requests',async()=>{
  const h=harness();await h.api.restore();assert.equal(h.swaps.length,0);
  assert.ok(h.Cloud.enabled('l-xi4nggg.github.io'));assert.ok(h.Cloud.enabled('127.0.0.1'));
  assert.ok(!h.Cloud.enabled('other.github.io'));assert.ok(!h.Cloud.enabled('l-xi4nggg.github.io.example.org'));
  await h.login('A',{read:async()=>{throw Object.assign(Error('quota'),{code:'resource-exhausted'})}});
  await flush();assert.equal(h.status.at(-1),'免费额度已用完');
  assert.ok([...h.jobs.values()][0].ms>3500000);
  h.api.merge(guest());assert.equal(h.view().pin,pin.id);assert.ok(h.api.pending());
  assert.ok([...h.jobs.values()][0].ms>3500000);
  await h.api.logout();assert.equal(h.jobs.size,0);
});
test('Cloud security rules restrict identity, fields, server timestamps, shards, read size and deletes',()=>{
  const rules=source('firebase/firestore.rules');
  for(const s of ['request.auth.uid == uid',"sign_in_provider == 'google.com'","d.keys().hasOnly(['v', 'at', 'payload'])",
    'd.at == request.time','d.payload.size() <= 65536','request.query.limit <= 32','allow delete: if false'])
    assert.ok(rules.includes(s),s);
  assert.doesNotMatch(rules,/allow .*if true/);
});
test('Guest and signed-in UI strings have Khmer and English equivalents',()=>{
  const locale=vm.runInNewContext(source('site/v2/languages.js')+'\nLodaLocale',
    {URL,location:{href:'http://localhost/'},document:{documentElement:{}}});
  for(const k of ['合并本机记录','暂不合并','已同步','退出登录','使用 Google 登录','同步暂停','账号说明','允许登录弹窗','继续使用 Google','免费额度已用完']){
    assert.match(locale.t(k,null,'km'),/[\u1780-\u17ff]/);
    assert.match(locale.t(k,null,'en'),/[A-Za-z]/);
  }
});
