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
  async function save(src,name,signal){
    const blob=await load(src,signal);
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download=name;
    document.body.append(link);
    try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)}
  }
  return {url,origin,limit,isHosted:src=>!!match(src),load,save};
})();
if(typeof module!=='undefined')module.exports=ImageHost;
