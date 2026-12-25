'use strict';
const Guest = (() => {
  const day = ms => Math.floor((ms + 7*3600000) / 86400000);
  const midnight = ms => day(ms)*86400000-7*3600000;
  const initial = () => ({
    favorite:[], published:[], downloads:{}, played:{}, seen:{}, copied:{}, pin:'',
    lastVisit:0, since:0, first:0, baseline:0
  });
  // The first seven calendar days form the inbox. Returning users can still
  // find unprocessed files after the current "since your visit" window changes.
  function visit(db,now,reload=false){
    if(!db.first){
      db.first=now;
      db.baseline=midnight(now)-6*86400000;
    }
    if(!reload||!db.since||day(now)!==day(db.lastVisit))db.since=db.lastVisit||db.baseline;
    db.lastVisit=now;
  }
  // Keep exact visit timestamps for sync. Count a release day as a whole,
  // without repeating yesterday when its last batch was already available.
  function arrivalStart(db,now,assets){
    if(db.since===db.baseline)return db.baseline;
    const today=midnight(now);
    if(db.since>=today)return today;
    const start=midnight(db.since),next=start+86400000;
    return assets.some(a=>a.time>=db.since&&a.time<next)?start:next;
  }
  const fileKey=(a,i)=>JSON.stringify([a.type,a.id,a.lang,a.files[i].key]);
  const entry=(db,a,i)=>db.downloads[fileKey(a,i)];
  const saved=(db,a,i)=>entry(db,a,i)?.hash===a.files[i].hash;
  const updated=(db,a)=>a.files.some((f,i)=>entry(db,a,i)&&!saved(db,a,i));
  function record(db,list,confirmed=false){
    for(const {a,index} of list){
      const key=fileKey(a,index);
      const old=db.downloads[key];
      db.downloads[key]={hash:a.files[index].hash,time:Date.now(),confirmed,
        previous:old?{hash:old.hash,time:old.time,confirmed:old.confirmed}:null};
    }
  }
  function undo(db,a,i){
    const key=fileKey(a,i),old=db.downloads[key]?.previous;
    if(old)db.downloads[key]=old;
    else delete db.downloads[key];
  }
  function store(onFailure){
    let db,channel,temporary=false;
    function fail(){
      if(temporary)return;
      temporary=true;
      onFailure();
    }
    const write=(d,reset=false)=>{
      if(temporary||!db)return;
      try{
        const tx=db.transaction('state','readwrite'),table=tx.objectStore('state');
        if(reset)table.clear();
        table.put(d,'guest');
        tx.onabort=fail;
        tx.oncomplete=()=>channel?.postMessage('changed');
      }catch{fail()}
    };
    const read=()=>new Promise(resolve=>{
      if(!db||temporary)return resolve(null);
      try{
        const req=db.transaction('state').objectStore('state').get('guest');
        req.onsuccess=()=>resolve(req.result);
        req.onerror=()=>{fail();resolve(null)};
      }catch{fail();resolve(null)}
    });
    async function open(sync){
      try{
        db=await new Promise((resolve,reject)=>{
          const request=indexedDB.open('loda.agency.library.v2',1);
          request.onupgradeneeded=()=>request.result.createObjectStore('state');
          request.onsuccess=()=>resolve(request.result);
          request.onerror=request.onblocked=reject;
        });
        if(typeof BroadcastChannel!=='undefined'){
          channel=new BroadcastChannel('loda.agency.library.v2.guest');
          channel.onmessage=async()=>{const d=await read();if(d)sync(d)};
        }
        return {...initial(),...await read()};
      }catch{fail();return initial()}
    }
    return {open,write};
  }
  return {day,initial,visit,arrivalStart,fileKey,saved,updated,record,undo,store};
})();
if(typeof module!=='undefined')module.exports=Guest;
