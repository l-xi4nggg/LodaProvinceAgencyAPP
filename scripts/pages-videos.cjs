'use strict';
// Only ordinary public MP4s move. Tutorials, posters and every source file stay intact.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const host=require('../site/image-host.js');
const site=path.join(__dirname,'../site');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function videos(catalog){
  return catalog.media.filter(row=>row.video&&!row.deleted&&row.category==='Video');
}
function read(dir,key){
  if(!/^media\/content\/V[0-9]+\.mp4$/.test(key))throw Error('Invalid video path');
  const p=path.resolve(dir,key),stat=fs.lstatSync(p);
  if(fs.realpathSync(p)!==p||!stat.isFile()||stat.size>host.videoLimit||stat.size===0)throw Error('Invalid video '+key);
  const bytes=fs.readFileSync(p);
  if(bytes.toString('ascii',4,8)!=='ftyp')throw Error('Invalid MP4 '+key);
  return bytes;
}
function attach(dir,catalog,manifest){
  const omitted=new Set();
  for(const item of videos(catalog)){
    if(!Object.hasOwn(manifest,item.url))continue;
    const {sha256:digest,revision}=manifest[item.url];
    if(hash(read(dir,item.url))!==digest)throw Error('Video changed, verify a new upload '+item.url);
    if(!item.poster||!fs.existsSync(path.join(dir,item.poster)))throw Error('Missing video poster '+item.url);
    item.hosted=host.videoURL(item.url,digest);
    if(!host.videoBackup(item.hosted,revision))throw Error('Invalid source revision '+item.url);
    item.videoRevision=revision;
    omitted.add(item.url);
  }
  for(const key of Object.keys(manifest))if(!omitted.has(key))throw Error('Review missing or retired video '+key);
  return omitted;
}
function stage(out,revision){
  if(!/^[a-f0-9]{40}$/.test(revision))throw Error('Specify the full public source revision');
  if(fs.existsSync(out))throw Error('Choose an empty, new staging directory');
  const catalog=JSON.parse(fs.readFileSync(path.join(site,'data.js'),'utf8').trim().slice(14,-1));
  const manifest={...require('./pages-videos.json')};
  const git=(...args)=>require('node:child_process').execFileSync('git',args,{cwd:site,encoding:'utf8'}).trim();
  for(const {url} of videos(catalog)){
    const data=read(site,url),digest=hash(data);
    if(Object.hasOwn(manifest,url))continue;
    if(git('rev-parse',revision+':site/'+url)!==git('hash-object','--',url))throw Error('Unpublished video '+url);
    manifest[url]={revision,sha256:digest};
  }
  const write=(name,x)=>fs.writeFileSync(path.join(out,name),JSON.stringify(x,null,2)+'\n');
  attach(site,catalog,manifest);
  fs.mkdirSync(out,{recursive:true});
  for(const [key,{sha256}] of Object.entries(manifest)){
    const file=path.join(out,'public',new URL(host.videoURL(key,sha256)).pathname);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    const bytes=read(site,key);
    if(hash(bytes)!==sha256)throw Error('Snapshot changed '+key);
    fs.writeFileSync(file,bytes,{flag:'wx'});
  }
  write('proposed.json',manifest);
  write('firebase.json',{hosting:{site:'loda-province-agency-app',public:'public',headers:[
    {source:'/videos/**',headers:[
      {key:'Access-Control-Allow-Origin',value:'*'},
      {key:'Cache-Control',value:'public,max-age=31536000,immutable'},
      {key:'X-Content-Type-Options',value:'nosniff'}
    ]}
  ]}});
  console.log('Prepared public videos:',Object.keys(manifest).length);
}
async function verify(manifest,backup=false){
  let done=0,bytes=0,index=0,failed=0;
  const entries=Object.entries(manifest);
  async function worker(){
    while(index<entries.length){
      const [key,{sha256:digest,revision}]=entries[index++];
      const primary=host.videoURL(key,digest),url=backup?host.videoBackup(primary,revision):primary;
      if(!url)throw Error('Invalid source revision '+key);
      const file=read(site,key),headers={Origin:'https://l-xi4nggg.github.io'};
      if(hash(file)!==digest)throw Error('Changed original '+key);
      for(let attempt=0;;attempt++){
        try{
          const request=async opts=>fetch(url,{headers:{...headers,...opts},redirect:'error',signal:AbortSignal.timeout(180000)});
          const mime=backup?/^(video\/mp4|application\/octet-stream)(;|$)/i:/^video\/mp4(;|$)/i;
          const valid=r=>r.headers.get('access-control-allow-origin')==='*'&&mime.test(r.headers.get('content-type'));
          const range=await request({Range:'bytes=0-31'});
          if(range.status!==206||!valid(range)||range.headers.get('content-range')!=='bytes 0-31/'+file.length){
            await range.body?.cancel();throw Error(key+' range/CORS '+range.status);
          }
          if(!file.subarray(0,32).equals(Buffer.from(await range.arrayBuffer())))throw Error('Invalid range '+key);
          const response=await request({});
          if(response.status!==200||!valid(response)||hash(Buffer.from(await response.arrayBuffer()))!==digest)throw Error('Invalid download '+key);
          bytes+=file.length;
          console.log('Verified',++done,key,file.length,digest);
          break;
        }catch(e){
          if(attempt===2){console.error('Failed',key,e.message,e.cause?.code||'');failed++;break}
          await new Promise(r=>setTimeout(r,4000*(attempt+1)));
        }
      }
    }
  }
  await Promise.all(Array.from({length:3},worker));
  if(failed)throw Error('Failed to verify '+failed+' videos');
  console.log('Verified videos, ranges, CORS and SHA-256:',done,bytes);
}
if(require.main===module){
  const [mode,folder]=process.argv.slice(2);
  const out=path.resolve(folder||'.');
  if(!out.startsWith(path.join(__dirname,'../.local')+path.sep))throw Error('Use a private staging folder under .local');
  if(mode==='stage')stage(out,process.argv[4]);
  else if(mode==='verify'||mode==='verify-backup')verify(require(path.join(out,'proposed.json')),mode==='verify-backup').catch(e=>{console.error(e.message);process.exitCode=1});
  else throw Error('Expected stage or verify');
}
module.exports={attach,videos,read,stage,verify};
