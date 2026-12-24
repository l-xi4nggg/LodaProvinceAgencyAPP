'use strict';
// Public material codes go to GA. Signed-in activity stays in a separate store.
const LibraryUsage=(()=>{
  function report(items,emit){
    const keys=new Set();
    for(const {a} of items){
      if(!['poster','video','guide','set'].includes(a.type)||!/^[A-Za-z0-9][A-Za-z0-9 _-]{0,47}$/.test(a.id||''))continue;
      keys.add(a.type+':'+a.id);
    }
    for(const key of keys)emit('library_download_item',{material_key:key});
  }
  function recorder(f,db,current,storage,clock=Date.now){
    const choices=uid=>'loda.v2.activity.optin.'+uid;
    const viewed=new Set(),blocked=new Set();
    let queue=Promise.resolve();
    function allowed(uid){
      if(!uid)return false;
      try{
        const choice=storage.getItem(choices(uid));
        return choice==null||choice==='yes';
      }catch{return false}
    }
    function mark(uid,delta=0){
      if(!uid||uid!==current()||!allowed(uid))return;
      const day=Math.floor((clock()+25200000)/86400000),key=uid+'-'+day;
      if((!delta&&viewed.has(key))||blocked.has(key))return;
      viewed.add(key);
      queue=queue.then(async()=>{
        if(current()!==uid||!allowed(uid)||blocked.has(key))return;
        const ref=f.doc(db,'agencyDaily',uid+'-'+day%30);
        await f.runTransaction(db,async tx=>{
          const prev=(await tx.get(ref)).data();
          if(current()!==uid||!allowed(uid))return;
          const downloads=(prev?.day===day?prev.downloads:0)+delta;
          tx.set(ref,{day,downloads,at:f.serverTimestamp()});
        },{maxAttempts:2});
      }).catch(()=>{ blocked.add(key) });
      return queue;
    }
    function choose(yes){
      const uid=current();
      if(!uid)return false;
      try{
        storage.setItem(choices(uid),yes?'yes':'no');
      }catch{return false}
      if(yes)mark(uid);
      return true;
    }
    return {choose,mark,enabled:()=>allowed(current())};
  }
  return {report,recorder};
})();
if(typeof module!=='undefined')module.exports=LibraryUsage;
