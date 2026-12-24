'use strict';
// The web client identifiers are public. Authorization is enforced in
// firebase/firestore.rules. Never pass account data to the analytics layer.
const LibraryCloud=(()=>{
  const config={
    apiKey:'AIzaSyCK25arUdchYTDqvlPId2pqPdWO1XqNumU',
    authDomain:'loda-province-agency-app.firebaseapp.com',
    projectId:'loda-province-agency-app',
    appId:'1:74604678753:web:98e1e98a79364956952420'
  };
  const enabled=host=>['127.0.0.1','localhost','l-xi4nggg.github.io'].includes(host);
  const hint='loda.agency.v2.google';
  const remember=value=>{try{if(value)localStorage.setItem(hint,'1');else localStorage.removeItem(hint)}catch{}};
  function returning(){try{return localStorage.getItem(hint)==='1'}catch{return false}}
  async function client(){
    if(!enabled(location.hostname))throw Error('Unsupported sign-in host');
    const cdn='https://www.gstatic.com/firebasejs/13.5.1/';
    const [core,authSdk,store]=await Promise.all(['app','auth','firestore-lite'].map(k=>import(cdn+'firebase-'+k+'.js')));
    const app=core.initializeApp(config,'LODA-Agency-V2');
    const auth=authSdk.getAuth(app),fire=store.getFirestore(app);
    const provider=new authSdk.GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    let usage;
    if(location.origin==='https://l-xi4nggg.github.io'&&location.pathname.startsWith('/LodaProvinceAgencyAPP/')){
      try{usage=LibraryUsage.recorder(store,fire,()=>auth.currentUser?.uid,localStorage)}catch{}
    }
    return {
      usage,
      watch:fn=>authSdk.onAuthStateChanged(auth,fn),
      current:()=>auth.currentUser?.uid,
      login:lang=>{auth.languageCode=lang==='zh'?'zh-CN':lang;return authSdk.signInWithPopup(auth,provider)},
      logout:()=>authSdk.signOut(auth),
      connection:uid=>connection(store,fire,uid)
    };
  }
  function connection(f,db,uid){
    const collection=f.collection(db,'users',uid,'state');
    return {
      async read(cursor){
        const args=[f.orderBy('at'),f.orderBy(f.documentId())];
        if(cursor)args.push(f.startAfter(new f.Timestamp(cursor[0],cursor[1]),cursor[2]));
        const page=await f.getDocs(f.query(collection,...args,f.limit(32)));
        return page.docs.map(doc=>{
          const data=doc.data(),at=data.at;
          return {id:doc.id,data,cursor:[at.seconds,at.nanoseconds,doc.id]};
        });
      },
      async commit(parts,guard,active){
        const refs=parts.map(([id])=>f.doc(collection,id));
        return f.runTransaction(db,async tx=>{
          if(!active())throw Error('Session ended');
          const docs=await Promise.all(refs.map(ref=>tx.get(ref)));
          if(!active())throw Error('Session ended');
          return parts.map(([id,entries],i)=>{
            const rows=guard.decode(id,docs[i].data());
            const merged=LibraryState.combine(rows,entries);
            const payload=LibraryState.encode(merged);
            if(payload!==docs[i].data()?.payload)
              tx.set(refs[i],{v:1,payload,at:f.serverTimestamp()});
            return merged;
          });
        },{maxAttempts:3});
      }
    };
  }

  // IndexedDB transactions serialize updates from different tabs. Never let
  // a delayed snapshot overwrite an unsent edit from another tab.
  function reconcile(stored,next){
    if(!stored)return next;
    const rows=new Map(stored.rows),dirty=new Set(stored.dirty),incoming=new Set(next.dirty);
    for(const [key,value] of next.rows){
      const old=rows.get(key);
      if(LibraryState.newer(value,old)){
        rows.set(key,value);
        if(incoming.has(key))dirty.add(key);else dirty.delete(key);
      }else if(value[1]===old[1]&&value[0]===old[0]&&!incoming.has(key))dirty.delete(key);
    }
    return {rows:[...rows],dirty:[...dirty],cursor:next.cursor};
  }
  function accountCache(onFailure,onFavorites){
    let opening;
    async function access(uid,value,signout=false){
      try{
        opening??=new Promise((resolve,reject)=>{
          const r=indexedDB.open('loda.agency.v2.accounts',1);
          r.onupgradeneeded=()=>r.result.createObjectStore('accounts');
          r.onerror=r.onblocked=reject;
          r.onsuccess=()=>resolve(r.result);
        });
        const db=await opening;
        return await new Promise((resolve,reject)=>{
          const tx=db.transaction('accounts',value?'readwrite':'readonly');
          const store=tx.objectStore('accounts'),req=store.get(uid);
          tx.onabort=reject;
          let changed=false;
          tx.oncomplete=()=>{
            resolve(req.result);
            if(changed)onFavorites(uid);
          };
          req.onsuccess=()=>{
            if(!value)return;
            const record=reconcile(req.result,value);
            if(!signout){
              const before=new Map(req.result?.rows);
              changed=record.rows.some(([key,entry])=>key.startsWith('favorite:')&&LibraryState.newer(entry,before.get(key)));
            }
            if(signout){
              // A fresh login pulls a fresh copy. Keep only offline edits,
              // scoped to this UID so logout never loses an unsent download.
              if(!record.dirty.length){store.delete(uid);return}
              const dirty=new Set(record.dirty);
              record.rows=record.rows.filter(([k])=>dirty.has(k));
              record.cursor=null;
            }
            store.put(record,uid);
          };
        });
      }catch{onFailure();return undefined}
    }
    return access;
  }
  function open({guard,guest,swap,update,status,storageFailed,connect=client,cache}){
    let sdk,loading,current,epoch=0,timer,retryAt=0,failures=0,lastSync=0;
    // Announce a committed local change, never broadcast account data or ids.
    let channel;
    cache??=accountCache(storageFailed,uid=>{
      if(current?.uid===uid)channel?.postMessage('favorites');
    });
    async function refreshFavorites(){
      const s=current;
      if(!active(s))return;
      const stored=await cache(s.uid);
      if(!active(s)||!s.state.refreshFavorites(stored))return;
      update(s.state.view());
      if(s.state.pending&&!s.busy)queue();
    }
    function active(s){return !!s&&s===current&&s.uid===sdk?.current()}
    function queue(ms=2500){
      if(!current)return;
      clearTimeout(timer);
      timer=setTimeout(sync,Math.max(ms,retryAt-Date.now()));
    }
    function save(d){
      const s=current;
      if(!active(s))return;
      s.state.capture(d);
      s.persist();
      if(s.state.pending){
        if(!s.busy&&Date.now()>=retryAt)status('待同步');
        queue();
      }
    }
    async function sync(){
      const s=current;
      if(!active(s)||s.busy)return;
      if(Date.now()<retryAt){queue();return}
      clearTimeout(timer);
      s.busy=true;status('同步中');
      let error;
      try{
        if(navigator.onLine===false)throw Error('Offline');
        await s.state.sync(s.remote,()=>active(s),s.persist);
      }catch(e){error=e}
      if(!active(s))return;
      s.busy=false;
      const data=s.state.view();
      if(!s.visited&&!error){
        guest.visit(data,Date.now(),Date.now()-data.lastVisit<1800000);
        s.visited=true;s.state.capture(data);s.persist();
      }
      update(data);
      if(error){
        const quota=error.code==='resource-exhausted'||error.code==='firestore/resource-exhausted';
        failures++;
        retryAt=Date.now()+(quota?3600000:Math.min(900000,15000*2**Math.min(6,failures-1)));
        status(quota?'免费额度已用完':'同步暂停');
        queue();
      }else{
        lastSync=Date.now();retryAt=failures=0;
        status(s.state.pending?'待同步':'已同步');
        if(s.state.pending)queue();
      }
    }
    function detach(){
      ++epoch;clearTimeout(timer);retryAt=failures=lastSync=0;
      channel?.close();channel=null;
      const old=current;
      current=null;
      if(old){cache(old.uid,old.state.snapshot(),true);swap(null)}
    }
    async function changed(user){
      if(user&&active(current))return;
      detach();
      if(!user){remember(false);return}
      const id=epoch,uid=user.uid;
      remember(true);
      const stored=await cache(uid);
      if(epoch!==id||sdk.current()!==uid)return;
      const state=LibraryState.create(guard,guest,stored);
      const s=current={uid,state,remote:sdk.connection(uid),busy:false,visited:false,
        persist(){if(active(s))cache(uid,state.snapshot())}};
      if(typeof BroadcastChannel!=='undefined'){
        try{
          channel=new BroadcastChannel('loda.agency.v2.favorites');
          channel.onmessage=refreshFavorites;
        }catch{} // Also recheck IndexedDB on focus or opening Favorites.
      }
      const d=state.view();
      if(!d.first)guest.visit(d,Date.now());
      sdk.usage?.mark(uid);
      swap({name:user.displayName||'Google',photo:user.photoURL},d);
      sync();
    }
    async function prepare(){
      if(!loading)loading=connect().then(c=>new Promise((resolve,reject)=>{
        sdk=c;
        c.watch(user=>changed(user).then(()=>resolve(c),reject));
      })).catch(e=>{loading=null;throw e});
      return loading;
    }
    function merge(d){
      if(!active(current))return;
      const count=current.state.mergeGuest(d);
      current.persist();update(current.state.view());
      if(current.state.pending){status('待同步');queue(0)}
      return count;
    }
    function resume(force=false){
      if(!current)return;
      refreshFavorites();
      if(active(current))sdk.usage?.mark(current.uid);
      if(force&&failures&&retryAt-Date.now()<=900000)retryAt=0;
      if(force||Date.now()-lastSync>120000)queue(100);
    }
    async function logout(){
      await sdk.logout();
      remember(false);
      if(current)detach();
    }
    return {prepare,login:lang=>sdk.login(lang),logout,save,merge,resume,refreshFavorites,
      get usage(){return active(current)?sdk.usage:null},
      countDownload(){if(active(current))sdk.usage?.mark(current.uid,1)},
      pending:()=>!!current?.state.pending,restore:()=>returning()?prepare():Promise.resolve()};
  }
  return {open,enabled,returning,reconcile,connection};
})();
if(typeof module!=='undefined')module.exports=LibraryCloud;
