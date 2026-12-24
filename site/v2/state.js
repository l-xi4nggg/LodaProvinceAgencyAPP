'use strict';
// Each entry is [logical time (ms), operation ID, value]. Null is a tombstone.
// One operation may cover many files. Replaying it never changes a newer entry.
const LibraryState=(()=>{
  const fields=['favorite','published','downloads','played','seen','copied'];
  const prefs=['pin','language','theme','visit'];
  const shard=key=>{
    let h=0;
    for(let i=0;i<key.length;i++)h=Math.imul(31,h)+key.charCodeAt(i)|0;
    return 'v1-'+((h^(h>>>16))&63).toString(16).padStart(2,'0');
  };
  const operation=()=>crypto.randomUUID().replaceAll('-','').slice(0,16);
  const newer=(a,b)=>!b||a[0]>b[0]||a[0]===b[0]&&a[1]>b[1];
  const timestamp=n=>Number.isSafeInteger(n)&&n>0&&n<=Date.now()+86400000;
  const hash=h=>typeof h==='string'&&/^[a-f0-9]{32}$/.test(h);
  const file=f=>f&&hash(f.hash)&&timestamp(f.time)&&typeof f.confirmed==='boolean';
  const download=f=>({hash:f.hash,time:f.time,confirmed:f.confirmed});
  function clean(k,v){
    if(k==='downloads')return {...download(v),previous:v.previous?download(v.previous):null};
    return v;
  }
  function valid(k,v){
    if(v===null)return true;
    switch(k){
      case 'favorite':case 'published':return v===true;
      case 'downloads':return file(v)&&(!v.previous||file(v.previous));
      case 'played':return v==='end'||Number.isFinite(v)&&v>=0&&v<=86400;
      case 'copied':case 'seen':return typeof v==='string'&&v.length<=1024&&v.split('.').every(hash);
      case 'pin':return typeof v==='string'&&v.length<=160;
      case 'language':return ['km','zh','en'].includes(v);
      case 'theme':return ['dark','light'].includes(v);
      case 'visit':return Array.isArray(v)&&v.length===4&&v.every(timestamp);
      default:return false;
    }
  }
  function flatten(d){
    const values=new Map();
    for(const k of fields){
      if(Array.isArray(d[k])){for(const id of d[k])values.set(k+':'+id,true)}
      else for(const [id,v] of Object.entries(d[k]))values.set(k+':'+id,clean(k,v));
    }
    for(const k of ['pin','language','theme'])if(d[k])values.set(k,d[k]);
    if(d.lastVisit)values.set('visit',[d.first,d.baseline,d.since,d.lastVisit]);
    return values;
  }
  function schema(assets,fileKey){
    const ids=new Map(assets.map(a=>[a.id,a]));
    const files=new Set(assets.flatMap(a=>a.files.map((_,i)=>fileKey(a,i))));
    function known(key,v){
      if(prefs.includes(key))return key!=='pin'||v===null||ids.get(v)?.type==='branch';
      const i=key.indexOf(':'),kind=key.slice(0,i),id=key.slice(i+1);
      if(kind==='downloads')return files.has(id);
      return i>0&&fields.includes(kind)&&ids.has(id)&&!Object.hasOwn(Object.prototype,id);
    }
    // Reject malformed remote records. Retain well-formed rows from other catalog
    // versions when rewriting a shard, but never render an unrecognized reference.
    function decode(part,doc){
      if(!doc)return new Map();
      if(doc.v!==1||typeof doc.payload!=='string'||doc.payload.length>65536)throw Error('Invalid state');
      const rows=JSON.parse(doc.payload),out=new Map();
      if(!Array.isArray(rows))throw Error('Invalid records');
      for(const row of rows){
        if(!Array.isArray(row)||row.length!==4)throw Error('Invalid record');
        const [key,time,id,value]=row;
        if(typeof key!=='string'||key.length>512||shard(key)!==part||out.has(key)||
          !timestamp(time)||typeof id!=='string'||!/^[a-f0-9]{16}$/.test(id))throw Error('Invalid operation');
        const kind=key.split(':',1)[0];
        if(!fields.includes(kind)&&!prefs.includes(key)||!valid(kind,value))throw Error('Invalid value');
        out.set(key,[time,id,value===null?null:clean(kind,value)]);
      }
      return out;
    }
    return {decode,known};
  }
  function encode(rows){
    const payload=JSON.stringify(Array.from(rows,([key,entry])=>[key,...entry]));
    if(payload.length>65536)throw Error('State partition full');
    return payload;
  }
  // Guest edits are dated locally, including edits made before sync was enabled.
  function trackGuest(d,prior,at=Date.now()){
    const now=flatten(d);
    d.edits??={};
    for(const [key,v] of now){
      if(key==='visit')continue;
      if(!d.edits[key]||prior&&JSON.stringify(prior.get(key))!==JSON.stringify(v))
        d.edits[key]=[prior?at:v?.time||d.lastVisit||at,operation()];
    }
    if(prior)for(const k of prior.keys())if(!now.has(k))delete d.edits[k];
    return now;
  }
  function create(guard,guest,cache={}){
    const rows=new Map(cache.rows),dirty=new Set(cache.dirty);
    let cursor=cache.cursor||null;
    function materialize(){
      const d=guest.initial();
      for(const [key,[when,op,v]] of rows){
        if(v===null||!guard.known(key,v))continue;
        if(key==='visit'){[d.first,d.baseline,d.since,d.lastVisit]=v;continue}
        if(prefs.includes(key)){d[key]=v;continue}
        const i=key.indexOf(':'),k=key.slice(0,i),id=key.slice(i+1);
        if(k==='favorite')(d.edits??={})[key]=[when,op];
        if(Array.isArray(d[k]))d[k].push(id);
        else d[k][id]=v;
      }
      return d;
    }
    let previous=flatten(materialize());
    function receive(entries,local=false){
      for(const [k,entry] of entries){
        const old=rows.get(k);
        if(newer(entry,old)){
          rows.set(k,entry);
          if(local)dirty.add(k);else dirty.delete(k);
        }else if(!local&&entry[1]===old[1]&&entry[0]===old[0])dirty.delete(k);
      }
    }
    // Other tabs can edit favorites without moving this tab's Firestore cursor.
    // Retain pending operations until the server has acknowledged them.
    function refreshFavorites(stored){
      if(!stored)return false;
      const pending=new Set(stored.dirty);
      let changed=false;
      for(const [key,entry] of stored.rows){
        if(!key.startsWith('favorite:')||!guard.known(key,entry[2])||!valid('favorite',entry[2]))continue;
        if(!newer(entry,rows.get(key)))continue;
        receive([[key,entry]],pending.has(key));
        changed=true;
      }
      return changed;
    }
    function capture(d,at=Date.now()){
      const next=flatten(d),id=operation();
      for(const key of new Set([...previous.keys(),...next.keys()])){
        const v=next.get(key)??null;
        if(JSON.stringify(previous.get(key)??null)===JSON.stringify(v))continue;
        if(!guard.known(key,v)||!valid(key.split(':',1)[0],v))continue;
        const time=Math.max(at,(rows.get(key)?.[0]||0)+1);
        if(key.startsWith('favorite:')){
          d.edits??={};
          if(v)d.edits[key]=[time,id];else delete d.edits[key];
        }
        rows.set(key,[time,id,v]);dirty.add(key);
      }
      previous=next;
    }
    function mergeGuest(d){
      let changed=0;
      for(const [key,v] of flatten(d)){
        // Visiting a page, pinning a guest theme or following a URL must not
        // change how the account opens on other devices.
        if(key==='visit'||key==='language'||key==='theme')continue;
        const edit=d.edits?.[key];
        if(!edit||!guard.known(key,v)||!valid(key.split(':',1)[0],v))continue;
        const entry=[...edit,v];
        if(!newer(entry,rows.get(key)))continue;
        receive([[key,entry]],true);changed++;
      }
      return changed;
    }
    function view(){const d=materialize();previous=flatten(d);return d}
    function changes(){
      const groups=new Map();
      for(const k of dirty){
        const part=shard(k);
        if(!groups.has(part))groups.set(part,new Map());
        groups.get(part).set(k,rows.get(k));
      }
      return groups;
    }
    function snapshot(){return {rows:[...rows],dirty:[...dirty],cursor}}
    // Cursors are advanced exclusively by successful ordered reads, never by a
    // local write. A write on device B can commit while device A is uploading.
    async function sync(remote,active,checkpoint){
      let page;
      do{
        page=await remote.read(cursor);
        if(!active())return;
        for(const doc of page){
          receive(guard.decode(doc.id,doc.data));
          cursor=doc.cursor;
        }
        if(page.length)checkpoint();
      }while(page.length===32);
      const queue=[...changes()];
      for(let i=0;i<queue.length;i+=8){
        if(!active())return;
        const updated=await remote.commit(queue.slice(i,i+8),guard,active);
        if(!active())return;
        for(const part of updated)receive(part);
        checkpoint();
      }
    }
    return {capture,mergeGuest,refreshFavorites,view,snapshot,sync,get pending(){return dirty.size>0}};
  }
  function combine(server,entries){
    for(const [key,value] of entries)if(newer(value,server.get(key)))server.set(key,value);
    return server;
  }
  return {schema,trackGuest,create,encode,combine,shard,newer};
})();
if(typeof module!=='undefined')module.exports=LibraryState;
