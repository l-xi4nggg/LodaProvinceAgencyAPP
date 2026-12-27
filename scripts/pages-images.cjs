'use strict';
// Keep the operational CLI out of the public site and Cloudflare credentials out of CI.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const host=require('../site/image-host.js');
const root=path.resolve(__dirname,'..'), site=path.join(root,'site');
const manifestPath=path.join(__dirname,'pages-images.json');
const project='loda-province-agency-images';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const allowed=/^media\/(?:content|facebook)\/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:jpe?g|png|webp)$/i;
// Historical downloads share a directory with branch avatars. Only these
// original poster numbers may be hosted outside content/ and facebook/.
const legacy=/^media\/(?:54[1-9]|55[0-2]|57[1-9]|5[89]\d|60\d|61[0-5])\.webp$/;
const read=(dir,name)=>fs.readFileSync(path.join(dir,name),'utf8').trim();
function setsFor(dir){
  const text=read(dir,'facebook-data.js');
  return JSON.parse(text.slice(text.indexOf('['),-1));
}
function eligible(catalog,sets){
  const posters=catalog.media.filter(f=>!f.deleted&&!f.video&&(
    (f.category==='Content Poster'&&(allowed.test(f.url)||legacy.test(f.url)))||
    (f.category==='មុខទំនិញដែលអាចផុស'&&legacy.test(f.url))));
  return [...posters,...sets.flatMap(s=>[...s.images,s.fixed]).filter(f=>allowed.test(f.url))];
}
function check(dir,file,hash){
  if(!(allowed.test(file)||legacy.test(file))||!/^[a-f0-9]{64}$/.test(hash))throw Error('Unexpected public image '+file);
  const p=path.join(dir,file), stat=fs.lstatSync(p);
  if(!stat.isFile()||stat.size===0||stat.size>host.limit||fs.realpathSync(p)!==path.resolve(p))
    throw Error('Invalid image '+file);
  const buf=fs.readFileSync(p);
  if(sha(buf)!==hash)throw Error('Published image changed. Keep the original and assign a new path: '+file);
  const [w,h]=require('./library-index.cjs').geometry(buf);
  if(!w||!h)throw Error('Invalid image format '+file);
  return host.url(file,hash);
}
function attach(dir,catalog,sets,manifest){
  const omit=new Set(),seen=new Set();
  for(const file of eligible(catalog,sets)){
    const key=file.url, hash=manifest.files[key],mirror=manifest.mirrors[key];
    if(hash&&mirror)throw Error('Ambiguous image route '+key);
    if(!hash&&!mirror)continue;
    const remote=check(dir,key,hash||mirror);
    if(hash){
      // Early posters never had a separate thumbnail. V2 uses their hosted original.
      if(file.thumbnail?!fs.existsSync(path.join(dir,file.thumbnail)):!file.category)
        throw Error('Missing local thumbnail '+key);
      file.hosted=remote;
      omit.add(key);
    }else file.mirror=remote;
    seen.add(key);
  }
  for(const key of [...Object.keys(manifest.files),...Object.keys(manifest.mirrors)]){
    if(!seen.has(key))throw Error('Review missing or retired image before publishing: '+key);
  }
  return omit;
}
function stage(dir,manifest,out){
  const entries=Object.entries({...manifest.mirrors,...manifest.files});
  if(!entries.length||entries.length+2>20000)throw Error('Empty snapshot or Pages Free file limit');
  for(const [file,hash] of entries){
    const url=check(dir,file,hash);
    const target=path.join(out,new URL(url).pathname);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.copyFileSync(path.join(dir,file),target);
  }
  fs.writeFileSync(path.join(out,'404.html'),'<!doctype html><title>404</title>Not found\n');
  fs.writeFileSync(path.join(out,'_headers'),'/images/*\n  Access-Control-Allow-Origin: *\n  X-Content-Type-Options: nosniff\n  Cache-Control: public, max-age=31536000, immutable\n');
  return entries.length;
}
function git(...args){
  return execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}).trim();
}
function newFiles(){
  return new Set([git('diff','--name-only','--no-renames','--diff-filter=A','HEAD','--','site/media'),
    git('ls-files','--others','--exclude-standard','--','site/media')].join('\n').split('\n').map(x=>x.slice(5)));
}
async function optimize(files,sets,added){
  const sharp=require('../.local/pages-tools/node_modules/sharp');
  const covers=new Set(sets.map(s=>s.fixed.url));
  let saved=0,collages=0;
  for(const file of files){
    const preview=file.thumbnail;
    if(!added.has(file.url))continue;
    if(added.has(preview)&&/^media\/(content|facebook)\/thumbs\/[\w.-]+\.webp$/i.test(preview)){
      const dest=path.join(site,preview),old=fs.statSync(dest).size;
      // Decode from memory. libvips can keep a file handle cached on Windows,
      // preventing replacement of a generated collage used as the thumbnail source.
      const buf=await sharp(fs.readFileSync(path.join(site,file.url))).rotate().resize({width:480,height:640,fit:'inside',withoutEnlargement:true}).webp({quality:78}).toBuffer();
      if(buf.length<old){fs.writeFileSync(dest,buf);saved+=old-buf.length}
    }
    // Only generated collage previews, never the individual downloads.
    if(covers.has(file.url)&&/-fixed\.jpg$/.test(file.url)&&file.size>300000){
      const dest=path.join(site,file.url);
      const {data,info}=await sharp(fs.readFileSync(dest)).jpeg({quality:84,mozjpeg:true}).toBuffer({resolveWithObject:true});
      if(info.width!==file.width||info.height!==file.height)throw Error('Unexpected preview dimensions '+file.url);
      if(data.length<file.size*0.85){
        saved+=file.size-data.length;
        fs.writeFileSync(dest,data);
        file.size=data.length;
        collages++;
      }
    }
  }
  if(collages)fs.writeFileSync(path.join(site,'facebook-data.js'),'window.LodaPhotoSets = '+JSON.stringify(sets)+';\n');
  console.log('New preview bytes saved:',saved,'Collages:',collages);
}
async function verify(entries){
  let index=0;
  async function worker(){
    while(index<entries.length){
      const [file,hash]=entries[index++],url=host.url(file,hash);
      for(let i=0;;i++){
        try{
          const response=await fetch(url,{headers:{Origin:'https://l-xi4nggg.github.io'},redirect:'error',signal:AbortSignal.timeout(30000)});
          if(response.status!==200||response.headers.get('access-control-allow-origin')!=='*'||
             !/^image\//i.test(response.headers.get('content-type'))||sha(Buffer.from(await response.arrayBuffer()))!==hash)
            throw Error('Response, CORS or hash mismatch '+response.status+' '+file);
          break;
        }catch(err){
          if(i>=5)throw err;
          await new Promise(resolve=>setTimeout(resolve,4000*(i+1)));
        }
      }
    }
  }
  await Promise.all(Array.from({length:Math.min(5,entries.length)},worker));
  console.log('Production downloads verified (CORS, type, SHA-256):',entries.length);
}
async function main(mode){
  const catalog=JSON.parse(read(site,'data.js').slice(14,-1)),sets=setsFor(site);
  const current=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
  const files=eligible(catalog,sets),added=newFiles();
  const downloads=new Set([...catalog.media,...sets.flatMap(s=>s.images)].map(x=>x.url));
  for(const s of sets)if(downloads.has(s.fixed.url))throw Error('Collage conflicts with a download '+s.fixed.url);
  for(const f of files)if(downloads.has(f.thumbnail))throw Error('Thumbnail conflicts with a download '+f.thumbnail);
  if(mode==='optimize')return optimize(files,sets,added);
  if(mode==='verify')return verify(Object.entries({...current.mirrors,...current.files}));
  if(!['plan','publish','pilot'].includes(mode))throw Error('Expected plan, optimize, pilot, publish or verify');
  const pilot=mode==='pilot';
  const candidates=pilot?[catalog.media.find(m=>m.code==='AA14'),...sets.find(s=>s.id==='KH-STEP-A').images]:
    files.filter(f=>added.has(f.url));
  const next=structuredClone(current),changes=[];
  for(const file of candidates){
    const key=file.url;
    if(next.files[key]||next.mirrors[key])continue;
    const hash=sha(fs.readFileSync(path.join(site,key)));
    next[pilot?'mirrors':'files'][key]=hash;
    changes.push([key,hash]);
  }
  const hosted=attach(site,catalog,sets,next);
  const countPlanned=Object.keys(next.files).length+Object.keys(next.mirrors).length;
  if(!pilot){
    if(countPlanned+2>20000)throw Error('Pages Free file limit');
    for(const item of files)if(!hosted.has(item.url))throw Error('Review missing image route '+item.url);
  }
  console.log('New images:',changes.length,'Total:',countPlanned);
  if(mode==='plan'){for(const [key] of changes)console.log(key);return}
  if(!changes.length)return;
  const head=git('rev-parse','HEAD');
  if(git('ls-remote','origin','refs/heads/main').split(/\s/)[0]!==head)throw Error('Refresh main before publishing');
  const tools=path.join(root,'.local','pages-tools');
  const temp=path.join(root,'.local','pages-phase1');
  fs.mkdirSync(temp,{recursive:true});
  const dir=fs.mkdtempSync(path.join(temp,'snapshot-'));
  const run=(args,stdio)=>execFileSync(process.execPath,[path.join(tools,'node_modules/wrangler/bin/wrangler.js'),...args],{
    cwd:temp,encoding:'utf8',stdio,env:{...process.env,npm_config_prefix:tools,WRANGLER_SEND_METRICS:'false',WRANGLER_NO_UPDATE_CHECK:'true',WRANGLER_HIDE_BANNER:'true'}});
  const who=run(['whoami'],['ignore','pipe','ignore']);
  if(!/(?<![a-z0-9._+-])puloda126@gmail\.com\b/i.test(who)||!/pages(?::write|\s+\(write\))/.test(who))throw Error('Confirm Pages authorization for puloda126');
  const count=stage(site,next,dir);
  console.log('Publishing static images:',count);
  run(['pages','deploy',dir,'--project-name',project,'--branch','main','--commit-dirty=true'],'inherit');
  await verify(changes);
  if(git('rev-parse','HEAD')!==head)throw Error('Source revision changed during deployment');
  const tmp=manifestPath+'.tmp';
  fs.writeFileSync(tmp,JSON.stringify(next,null,2)+'\n');
  fs.renameSync(tmp,manifestPath);
  console.log('Updated verified image manifest.');
}
if(require.main===module)main(process.argv[2]).catch(e=>{console.error(e.message,e.cause?.code||'');process.exitCode=1});
module.exports={setsFor,eligible,attach,stage,check};
