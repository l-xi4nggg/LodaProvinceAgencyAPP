'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'../site'),port=Number(process.argv[2]||4390);
const raw=JSON.parse(fs.readFileSync(path.join(root,'data.js'),'utf8').trim().slice(14,-1));
const removed=new Set(raw.media.filter(i=>i.deleted).flatMap(i=>[i.url,i.thumbnail,i.poster]));
raw.media=raw.media.filter(i=>!i.deleted);
for (const i of raw.media)for(const key of [i.url,i.thumbnail,i.poster])removed.delete(key);
const catalog=require('./package-pages.cjs').sizedCatalog(root,raw);
const metadata=require('./library-index.cjs').build(root,raw);
const mime={css:'text/css',js:'text/javascript',html:'text/html',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',ttf:'font/ttf',json:'application/json',mp4:'video/mp4',mov:'video/quicktime'};
http.createServer((req,res)=>{
  function end(code){res.writeHead(code);res.end()}
  if(!['GET','HEAD'].includes(req.method)||!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host))return end(403);
  let url;
  try{url=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).slice(1)}catch{return end(400)}
  if(!url||url.endsWith('/'))url+='index.html';
  const file=path.resolve(root,url),type=mime[path.extname(file).slice(1).toLowerCase()];
  if(!file.startsWith(root+path.sep)||!type||removed.has(url))return end(404);
  res.setHeader('Content-Type',type);
  res.setHeader('Cache-Control','no-store');
  if(url==='data.js'||url==='v2/files.js')return res.end(url==='data.js'?catalog:metadata);
  const stat=fs.statSync(file,{throwIfNoEntry:false});
  if(!stat?.isFile())return end(404);
  const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start=range?Number(range[1]):0,endAt=range?.[2]?Math.min(stat.size-1,Number(range[2])):stat.size-1;
  if(start>endAt)return end(416);
  res.setHeader('Accept-Ranges','bytes');
  if(range)res.setHeader('Content-Range','bytes '+start+'-'+endAt+'/'+stat.size);
  res.writeHead(range?206:200,{'Content-Length':endAt-start+1});
  if(req.method==='HEAD')return res.end();
  const stream=fs.createReadStream(file,{start,end:endAt});
  res.on('close',()=>stream.destroy());stream.on('error',()=>res.destroy());stream.pipe(res);
}).listen(port,'127.0.0.1',()=>console.log('Local V2: http://127.0.0.1:'+port+'/?version=v2'));
