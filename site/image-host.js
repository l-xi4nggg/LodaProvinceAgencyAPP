'use strict';
// Only published, content-addressed images may be fetched cross-origin.
const ImageHost=(()=>{
  const origin='https://loda-province-agency-images.pages.dev';
  const pattern=/^([a-f0-9]{64})\/([A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:jpe?g|png|webp))$/i;
  const prefix=origin+'/images/';
  const limit=25*1024*1024;
  function match(url){
    return typeof url==='string'&&url.startsWith(prefix)&&pattern.exec(url.slice(prefix.length));
  }
  function url(path,hash){
    const target=prefix+hash+'/'+path.split('/').pop();
    if(!match(target))throw Error('Invalid image path');
    return target;
  }
  async function load(src,signal){
    const parts=match(src);
    if(!parts)throw Error('Unknown image source');
    const response=await fetch(src,{signal,mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
    if(response.status!==200||!/^image\/(png|jpeg|webp)(;|$)/i.test(response.headers.get('content-type')||'')||
      Number(response.headers.get('content-length'))>limit)throw Error('Invalid image response');
    const blob=await response.blob();
    if(!blob.size||blob.size>limit)throw Error('Invalid image size');
    const bytes=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
    const hash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==parts[1])throw Error('Image checksum mismatch');
    signal?.throwIfAborted();
    return blob;
  }
  let retryAfter=0;
  async function preferred(mirror,signal){
    signal?.throwIfAborted();
    if(!match(mirror)||Date.now()<retryAfter)return null;
    const request=new AbortController();
    const cancel=()=>request.abort();
    signal?.addEventListener('abort',cancel,{once:true});
    const timer=setTimeout(cancel,6000);
    try{
      const blob=await load(mirror,request.signal);
      signal?.throwIfAborted();
      return blob;
    }catch{
      // Do not turn a cancelled download into a new request. During an
      // outage, let the rest of a batch use the original site immediately.
      signal?.throwIfAborted();
      retryAfter=Date.now()+30000;
      return null;
    }finally{
      clearTimeout(timer);
      signal?.removeEventListener('abort',cancel);
    }
  }
  function handles(link){
    return !!(match(link.href)||match(link.dataset?.mirror));
  }
  async function saveLink(anchor,signal){
    // Snapshot before awaiting. A user can navigate to another photo midway.
    const {href,download}=anchor;
    const blob=match(href)?await load(href,signal):await preferred(anchor.dataset.mirror,signal);
    signal?.throwIfAborted();
    if(!blob&&new URL(href).origin!==location.origin)throw Error('Invalid fallback');
    const link=document.createElement('a');
    link.href=blob?URL.createObjectURL(blob):href;
    link.download=download;
    document.body.append(link);
    try{link.click()}finally{link.remove();if(blob)setTimeout(()=>URL.revokeObjectURL(link.href),60000)}
  }
  return {url,origin,limit,isHosted:src=>!!match(src),load,preferred,handles,saveLink};
})();
if(typeof module!=='undefined')module.exports=ImageHost;
