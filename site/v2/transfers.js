'use strict';
// The browser can accept a request without saving it. Only a successfully
// closed writable (or explicit user confirmation) marks a completed file.
const Transfers=(()=>{
 const cap=60*1024*1024;
 function parts(entries){
   const chunks=[];
   let group=[],size=0;
   for(const item of entries){
     if(group.length&&size+item.bytes>cap){chunks.push(group);group=[];size=0}
     group.push(item);size+=item.bytes;
   }
   if(group.length)chunks.push(group);
   return chunks;
 }
 function request(blob,name){
   const link=document.createElement('a');
   link.href=URL.createObjectURL(blob);link.download=name;
   document.body.append(link);
   try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)}
 }
 async function one(item,signal){
   let blob;
   const host=typeof ImageHost!=='undefined'?ImageHost:null;
   if(typeof item.text==='string')blob=new Blob([item.text],{type:'text/plain;charset=utf-8'});
   else if(host?.isHosted(item.src))blob=await host.load(item.src,signal);
   else if(host?.isHosted(item.mirror)){
     // The pilot keeps its original GitHub Pages path even during an outage.
     try{blob=await host.load(item.mirror,AbortSignal.any([signal,AbortSignal.timeout(6000)]))}
     catch{signal.throwIfAborted()}
   }
   if(!blob){
     const response=await fetch(item.src,{signal,mode:'same-origin',credentials:'omit'});
     if(!response.ok||response.headers.get('Content-Type')?.includes('text/html'))throw Error('Unavailable');
     blob=await response.blob();
   }
   signal.throwIfAborted();
   if(!blob.size||item.bytes!==blob.size)throw Error('Incomplete');
   request(blob,item.name);
 }
 async function run(entries,signal,record,progress){
   const loose=entries.filter(x=>x.a.type==='set'),regular=entries.filter(x=>x.a.type!=='set');
   let done=0;
   const stream=regular.length>1&&typeof window.showSaveFilePicker==='function'&&regular.reduce((n,x)=>n+x.bytes,0)>cap;
   let part=0;
   for(const chunk of stream?[regular]:parts(regular)){
     signal.throwIfAborted();
     const name='LODA-'+String(++part).padStart(2,'0')+'.zip';
     let writable;
     try{
       if(stream){
         const handle=await window.showSaveFilePicker({suggestedName:name});
         signal.throwIfAborted();
         writable=await handle.createWritable();
       }
       if(chunk.length===1)await one(chunk[0],signal);
       else{
         const zip=await LodaZip.create(chunk.map(x=>({name:x.a.id+'/'+x.name,size:x.bytes,url:x.src,text:x.text})),
           {signal,writable,onProgress:n=>progress(done+n)});
         signal.throwIfAborted();
         if(writable)await writable.close();
         else request(zip,name);
       }
     }catch(error){if(writable)await writable.abort().catch(()=>{});throw error}
     record(chunk,!!writable);
     progress(done+=chunk.length);
   }
   for(const item of loose){
     if(done)await new Promise(resolve=>setTimeout(resolve,470));
     signal.throwIfAborted();
     await one(item,signal);
     record([item],false);
     progress(++done);
   }
 }
 return {one,run,parts};
})();
if(typeof module!=='undefined')module.exports=Transfers;
