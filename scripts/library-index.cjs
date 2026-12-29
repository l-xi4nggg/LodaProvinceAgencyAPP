'use strict';
// Generated alongside the public catalog. Hash the actual download, never titles,
// URL query strings, timestamps, covers or classification fields.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const hash=buf=>crypto.createHash('sha256').update(buf).digest('hex').slice(0,32);
function geometry(b) {
  const u=i=>b.readUInt32BE(i);
  if(b.toString('ascii',1,4)==='PNG')return [u(16),u(20)];
  if(b.toString('ascii',8,12)==='WEBP'){
    const type=b.toString('ascii',12,16);
    if(type==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
    if(type==='VP8L'){const n=b.readUInt32LE(21);return [1+(n&16383),1+((n>>>14)&16383)]}
    return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
  }
  if(b.readUInt16BE(0)===0xffd8){
    for(let i=2;i+10<b.length;){
      if(b[i++]!==255)continue;
      while(b[i]===255)i++;
      const n=b[i++];
      if(n===218)break;
      if(n>=192&&n<=207&&![196,200,204].includes(n))return [b.readUInt16BE(i+5),b.readUInt16BE(i+3)];
      i+=b.readUInt16BE(i);
    }
  }
  let width=0,height=0,duration=0;
  // Read ISO BMFF movie and track headers without a runtime codec dependency.
  function boxes(i,end){
    while(i+8<=end){
      const size=u(i),type=b.toString('ascii',i+4,i+8);
      const len=size===1?Number(b.readBigUInt64BE(i+8)):size||end-i;
      if(len<8||i+len>end)break;
      const j=i+(size===1?16:8);
      if(type==='moov'||type==='trak')boxes(j,i+len);
      if(type==='mvhd'){
        const s=j+(b[j]===1?20:12);
        duration=Math.round((b[j]===1?Number(b.readBigUInt64BE(s+4)):u(s+4))/u(s)*1000)/1000;
      }
      if(type==='tkhd'){
        const k=j+(b[j]===1?88:76);
        let w=u(k)>>>16,h=u(k+4)>>>16;
        if(!u(k-36)&&u(k-32))[w,h]=[h,w];
        if(w*h>width*height){width=w;height=h}
      }
      i+=len;
    }
  }
  boxes(0,b.length);
  return [width,height,duration];
}
const {isPublished}=require('../site/v2/catalog.js');
function build(site,catalog){
  const read=name=>fs.readFileSync(path.join(site,name),'utf8').trim();
  const sets=JSON.parse(read('facebook-data.js').split(/=\s*(?=\[)/,2)[1].slice(0,-1));
  const captions=JSON.parse(read('captions.js').split(/=\s*(?=\[)/,2)[1].slice(0,-1));
  const files={};
  for(const file of [...catalog.media.filter(isPublished),...sets.filter(isPublished).flatMap(x=>x.images)]){
    const data=fs.readFileSync(path.join(site,file.url));
    const [w,h,seconds]=geometry(data);
    if(!data.length||!w||!h||(file.video&&!seconds))throw Error('Missing metadata: '+file.url);
    files[file.url]={hash:hash(data),bytes:data.length,w,h,...(seconds?{seconds}:{})};
  }
  // TXT downloads validate their byte count against the displayed caption.
  const PostCopy=require('../site/post-copy.js');
  for(const c of PostCopy.captions(captions.filter(isPublished)))files[c.code]={hash:hash(c.text),bytes:Buffer.byteLength(c.text)};
  return 'const libraryFiles='+JSON.stringify(files)+';\n';
}
module.exports={build,hash,geometry};
