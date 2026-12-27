'use strict';
// Scheduled publication of approved TG product videos. The main branch is
// untouched until the caller has also verified images and tested the V2 build.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {attach,read,stage,verify,videos}=require('./pages-videos.cjs');
const root=path.resolve(__dirname,'..'),site=path.join(root,'site'),local=path.join(root,'.local');
const manifestFile=path.join(__dirname,'pages-videos.json');
const ref='refs/heads/media/video-sources',project='loda-province-agency-app';
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const json=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const catalog=()=>JSON.parse(fs.readFileSync(path.join(site,'data.js'),'utf8').trim().slice(14,-1));
function additions(data,current){
  const known=new Set(),fresh=[];
  for(const m of videos(data)){
    if(known.has(m.url))throw Error('Duplicate video '+m.url);
    known.add(m.url);
    if(Object.hasOwn(current,m.url))continue;
    if(m.group!=='P'||!/^V\d+$/.test(m.code)||m.url!=='media/content/'+m.code+'.mp4'||
      ![m.km,m.en,m.zh,m.file].every(s=>typeof s==='string'&&s.trim())||
      !m.file.startsWith(m.code+'_')||!m.file.endsWith('.mp4')||
      !/^media\/content\/(?:thumbs\/)?[\w-]+\.(jpg|jpeg|webp|png)$/i.test(m.poster))
      throw Error('Review new TG product video '+m.url);
    fresh.push(m);
  }
  for(const key of Object.keys(current))if(!known.has(key))throw Error('Missing published clip '+key);
  return fresh;
}
function authorize(dir,source,fresh,records,current){
  if(!Array.isArray(records)||records.length!==fresh.length)throw Error('Expected an exact TG source list');
  const used=new Set(Object.values(current).map(x=>x.sha256)),sources=new Set();
  const tg=path.resolve(source,'TG Content Group');
  if(fs.realpathSync(tg)!==tg)throw Error('Expected original TG folder');
  const changes={};
  for(const m of fresh){
    const row=records.find(x=>x.url===m.url);
    if(!row||!/^TG Content Group\/[^:\\\0]+\.(mp4|mov|m4v|mkv|webm|avi)$/i.test(row.name)||
        /外省招商|分省招募|省县网点加盟/.test(row.name)||row.name.split('/').some(s=>!s||s==='..'||s==='.'))
      throw Error('Invalid TG source for '+m.url);
    const original=path.resolve(source,row.name);
    if(!original.startsWith(tg+path.sep)||fs.realpathSync(original)!==original||
       !fs.statSync(original).isFile()||digest(fs.readFileSync(original))!==row.sha256)
      throw Error('Source changed for '+m.url);
    const hash=digest(read(dir,m.url));
    if(sources.has(row.sha256)||used.has(hash)||hash!==row.outputSha256||!fs.lstatSync(path.join(dir,m.poster)).isFile())
      throw Error('Duplicate, missing preview or changed export '+m.url);
    sources.add(row.sha256);
    used.add(hash);
    changes[m.url]=hash;
  }
  return changes;
}
function git(cwd,args,env={},input){
  return execFileSync('git',args,{cwd,input,encoding:'utf8',env:{...process.env,GIT_TERMINAL_PROMPT:'0',...env}}).trim();
}
function checkHead(){
  const remote=git(root,['remote','get-url','--push','origin']);
  if(remote!=='https://github.com/l-xi4nggg/LodaProvinceAgencyAPP.git'||
     git(root,['remote','get-url','origin'])!==remote)throw Error('Check publication repository');
  const head=git(root,['rev-parse','HEAD']);
  if(git(root,['ls-remote','origin','refs/heads/main']).split(/\s/)[0]!==head||
     git(root,['status','--porcelain','--','scripts/pages-videos.json']))throw Error('Refresh main and review the video manifest');
  return head;
}
// A separate index prevents source backups from including unrelated staged
// changes. The dedicated branch is append-only and never triggers Pages.
function backup(cwd,temp,changes){
  const env={GIT_INDEX_FILE:path.join(temp,'video-index')};
  const run=(...args)=>git(cwd,args,env);
  const parent=run('ls-remote','origin',ref).split(/\s/)[0];
  if(parent){
    run('fetch','--no-tags','origin',ref);
    if(run('rev-parse','FETCH_HEAD')!==parent)throw Error('Backup branch changed');
    run('read-tree',parent);
  }else run('read-tree','--empty');
  for(const [key,hash] of Object.entries(changes)){
    if(!/^media\/content\/V\d+\.mp4$/.test(key))throw Error('Invalid backup path');
    const file='site/'+key;
    const bytes=read(path.join(cwd,'site'),key);
    if(digest(bytes)!==hash)throw Error('Export changed '+key);
    const id=git(cwd,['hash-object','-w','--stdin'],env,bytes);
    const old=run('ls-files','--stage','--',file);
    if(old&&!old.includes(' '+id+' '))throw Error('Video backup conflict '+key);
    run('update-index','--add','--cacheinfo','100644',id,file);
  }
  const tree=run('write-tree');
  if(parent&&run('rev-parse',parent+'^{tree}')===tree)return parent;
  const revision=run('-c','user.name=Codex','-c','user.email=codex@localhost','commit-tree',tree,
    ...(parent?['-p',parent]:[]),'-m','Back up approved TG product video exports');
  run('push','origin',revision+':'+ref);
  return revision;
}
function hosting(dir){
  const cli=['pages-tools','pages-phase3/tools'].map(d=>path.join(local,d,'node_modules/firebase-tools/lib/bin/firebase.js')).find(x=>fs.existsSync(x));
  if(!cli)throw Error('Install firebase-tools in .local/pages-tools');
  return (args,cwd=dir)=>execFileSync(process.execPath,[cli,...args,'--account','puloda126@gmail.com','--project',project,'--non-interactive'],{
    cwd,encoding:'utf8',stdio:['ignore','pipe','pipe'],env:{...process.env,FIREBASE_HOSTING_UPLOAD_CONCURRENCY:'3',FIREBASE_CLI_DISABLE_UPDATE_CHECK:'true'}
  });
}
async function release(changes,ops){
  if(!Object.keys(changes).length)return;
  const revision=ops.backup(changes);
  const next=ops.stage(revision),delta={};
  for(const [key,hash] of Object.entries(changes)){
    if(next[key]?.sha256!==hash||next[key].revision!==revision)throw Error('Proposed route changed '+key);
    delta[key]=next[key];
  }
  await ops.verify(delta,true);
  ops.deploy();
  await ops.verify(delta,false);
  ops.save(next);
}
async function main(mode,filename,confirmed){
  if(!['plan','publish'].includes(mode))throw Error('Expected plan or publish');
  const current=json(manifestFile),data=catalog(),fresh=additions(data,current);
  console.log('New product videos:',fresh.length,'Existing hosted:',Object.keys(current).length);
  if(!fresh.length)return;
  attach(site,data,current);
  const list=path.resolve(filename||'.');
  if(!list.startsWith(local+path.sep)||fs.realpathSync(list)!==list)throw Error('Use a private TG list in .local');
  const changes=authorize(site,'E:/ChatGPT(Work)',fresh,json(list),current);
  const bytes=keys=>keys.reduce((n,key)=>n+fs.statSync(path.join(site,key)).size,0);
  console.log('New bytes:',bytes(Object.keys(changes)),'Total snapshot bytes:',bytes([...Object.keys(current),...Object.keys(changes)]));
  if(bytes([...Object.keys(current),...Object.keys(changes)])>=10_000_000_000)throw Error('Review free Hosting storage');
  for(const key of Object.keys(changes))console.log(key);
  if(mode==='plan')return;
  if(confirmed!=='--spark-confirmed')throw Error('Verify Spark and free quotas before publishing');
  const base=checkHead(),tmp=fs.mkdtempSync(path.join(local,'tg-deploy-')),out=path.join(tmp,'snapshot');
  const firebase=hosting(tmp);
  const sites=JSON.parse(firebase(['hosting:sites:list','--json'])).result.sites;
  if(!sites.some(s=>s.defaultUrl==='https://'+project+'.web.app'&&s.type==='DEFAULT_SITE'))throw Error('Wrong Firebase site');
  const guard=()=>{if(checkHead()!==base)throw Error('Base changed during publication')};
  await release(changes,{
    backup:files=>backup(root,tmp,files),
    stage:revision=>{
      stage(out,revision);
      const proposal=json(path.join(out,'proposed.json'));
      if(Object.keys(proposal).length!==Object.keys(current).length+fresh.length)throw Error('Video list changed');
      return proposal;
    },
    verify,
    deploy:()=>{
      guard();
      firebase(['deploy','--only','hosting'],out);
    },
    save:next=>{
      guard();
      const file=path.join(tmp,'verified.json');
      fs.writeFileSync(file,JSON.stringify(next,null,2)+'\n',{flag:'wx'});
      fs.renameSync(file,manifestFile);
      console.log('Saved verified Firebase routes:',fresh.length);
    }
  });
}
if(require.main===module)main(...process.argv.slice(2)).catch(e=>{
  console.error(e.cmd?'Publication command failed. Check login, Spark quota and branch state.':e.message);
  process.exitCode=1;
});
module.exports={additions,authorize,backup,release};
