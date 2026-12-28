'use strict';
// Keep source validation and history keys independent of the exported format.
const Transfers=(()=>{
 function request(blob,name){
   const link=document.createElement('a');
   link.href=URL.createObjectURL(blob);link.download=name;
   document.body.append(link);
   try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),15000)}
 }
 async function profilePNG(blob,signal){
   const header=new Uint8Array(await blob.slice(0,8).arrayBuffer());
   if([137,80,78,71,13,10,26,10].every((v,i)=>v===header[i]))
     return blob.type==='image/png'?blob:blob.slice(0,blob.size,'image/png');
   const image=new Image(),url=URL.createObjectURL(blob),canvas=document.createElement('canvas');
   try{
     image.src=url;
     await image.decode();
     signal.throwIfAborted();
     canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
     const ctx=canvas.getContext('2d');
     if(!ctx||!canvas.width||!canvas.height)throw Error('Invalid image');
     ctx.drawImage(image,0,0);
     const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
     if(!png?.size||png.type!=='image/png')throw Error('PNG export failed');
     return png;
   }finally{
     canvas.width=canvas.height=0;
     URL.revokeObjectURL(url);
   }
 }
 async function prepare(item,signal){
   signal.throwIfAborted();
   let blob;
   const host=typeof ImageHost!=='undefined'?ImageHost:null;
   if(typeof item.text==='string')blob=new Blob([item.text],{type:'text/plain;charset=utf-8'});
   else if(host?.isHosted(item.src))blob=await host.load(item.src,signal,item.videoRevision);
   else if(item.mirror&&host)blob=await host.preferred(item.mirror,signal);
   if(!blob){
     const response=await fetch(item.src,{signal,mode:'same-origin',credentials:'omit'});
     if(!response.ok||response.headers.get('Content-Type')?.includes('text/html'))throw Error('Unavailable');
     blob=await response.blob();
   }
   signal.throwIfAborted();
   if(!blob.size||item.bytes!==blob.size)throw Error('Incomplete');
   let name=item.name;
   if(item.a?.type==='branch'){
     blob=await profilePNG(blob,signal);
     name=name.replace(/\.[^.]+$/,'')+'.png';
   }
   signal.throwIfAborted();
   return {blob,name};
 }
 async function one(item,signal){
   const {blob,name}=await prepare(item,signal);
   signal.throwIfAborted();
   request(blob,name);
 }
 const picture=item=>['branch','poster','set'].includes(item.a.type);
 function supportsAlbum(items){
   return navigator.maxTouchPoints>0&&typeof navigator.share==='function'&&
     typeof navigator.canShare==='function'&&typeof File==='function'&&items.some(picture);
 }
 // Prepare a small set before the next tap. Sharing requires a fresh user
 // gesture, and the native sheet can reject a particular file type or count.
 async function run(entries,signal,record,progress,offerAlbum){
   let done=0,direct=0;
   while(done<entries.length){
     const batch=[],prepared=[];
     let bytes=0;
     do{
       const item=entries[done+batch.length];
       const {blob,name}=await prepare(item,signal);
       batch.push(item);
       prepared.push({blob,name});
       bytes+=blob.size;
       progress(done+batch.length);
     }while(offerAlbum&&picture(batch[0])&&batch.length<10&&bytes<16*1024*1024&&
       done+batch.length<entries.length&&picture(entries[done+batch.length]));
     signal.throwIfAborted();
     let shared=false;
     if(offerAlbum&&picture(batch[0])){
       let files,supported=false;
       try{
         files=prepared.map(({blob,name})=>new File([blob],name,{type:blob.type}));
         supported=navigator.canShare({files});
       }catch{}
       if(supported){
         shared=await offerAlbum(files,done,batch);
         signal.throwIfAborted();
         if(!shared)offerAlbum=null;
       }
     }
     // A request or share handoff is not proof that the device saved it.
     if(shared)record(batch,false);
     else for(const [i,item] of batch.entries()){
       if(direct)await new Promise(resolve=>setTimeout(resolve,470));
       signal.throwIfAborted();
       request(prepared[i].blob,prepared[i].name);
       record([item],false);
       direct++;
     }
     done+=batch.length;
   }
   return direct;
 }
 return {one,run,supportsAlbum};
})();
if(typeof module!=='undefined')module.exports=Transfers;
