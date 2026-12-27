'use strict';
// Only published, content-addressed library media may be fetched cross-origin.
const ImageHost=(()=>{
  const origin='https://loda-province-agency-images.pages.dev';
  const pattern=/^([a-f0-9]{64})\/([A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:jpe?g|png|webp))$/i;
  const prefix=origin+'/images/';
  const limit=25*1024*1024;
  const videoPrefix='https://loda-province-agency-app.web.app/videos/';
  const backupPrefix='https://raw.githubusercontent.com/l-xi4nggg/LodaProvinceAgencyAPP/';
  const videoLimit=60*1024*1024;
  function matchVideo(url){
    return typeof url==='string'&&url.startsWith(videoPrefix)&&
      /^([a-f0-9]{64})\/(V[0-9]+\.mp4)$/.exec(url.slice(videoPrefix.length));
  }
  function videoURL(path,hash){
    if(!/^media\/content\/V[0-9]+\.mp4$/.test(path))throw Error('Invalid video path');
    const target=videoPrefix+hash+'/'+path.split('/').pop();
    if(!matchVideo(target))throw Error('Invalid video path');
    return target;
  }
  function videoBackup(url,revision){
    const parts=matchVideo(url);
    if(!parts||!/^[a-f0-9]{40}$/.test(revision))return '';
    return backupPrefix+revision+'/site/media/content/'+parts[2]+'?sha256='+parts[1];
  }
  function match(url){
    return typeof url==='string'&&url.startsWith(prefix)&&pattern.exec(url.slice(prefix.length));
  }
  function url(path,hash){
    const target=prefix+hash+'/'+path.split('/').pop();
    if(!match(target))throw Error('Invalid image path');
    return target;
  }
  async function checked(src,signal,parts,video,backup=false){
    const max=video?videoLimit:limit;
    const mime=backup?/^(?:video\/mp4|application\/octet-stream)(;|$)/i:
      video?/^video\/mp4(;|$)/i:/^image\/(png|jpeg|webp)(;|$)/i;
    const response=await fetch(src,{signal,mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
    if(response.status>=500)throw TypeError('Media host unavailable');
    if(response.status!==200||!mime.test(response.headers.get('content-type')||'')||
      Number(response.headers.get('content-length'))>max)throw Error('Invalid media response');
    const blob=await response.blob();
    if(!blob.size||blob.size>max)throw Error('Invalid media size');
    const bytes=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
    const hash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==parts[1])throw Error('Media checksum mismatch');
    signal?.throwIfAborted();
    return video?blob.slice(0,blob.size,'video/mp4'):blob;
  }
  async function load(src,signal,revision){
    signal?.throwIfAborted();
    const video=matchVideo(src),parts=video||match(src);
    if(!parts)throw Error('Unknown media source');
    try{return await checked(src,signal,parts,video)}
    catch(e){
      signal?.throwIfAborted();
      const backup=videoBackup(src,revision);
      if(backup)return checked(backup,signal,parts,true,true);
      // A brief connection loss should not discard an entire group download.
      if(video||!(e instanceof TypeError))throw e;
      await new Promise(resolve=>setTimeout(resolve,650));
      signal?.throwIfAborted();
      return checked(src,signal,parts,false);
    }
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
  return {url,origin,limit,videoURL,videoBackup,videoLimit,isHosted:src=>!!(match(src)||matchVideo(src)),load,preferred,handles,saveLink};
})();
if(typeof module!=='undefined')module.exports=ImageHost;
