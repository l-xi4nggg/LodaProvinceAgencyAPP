'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {additions,authorize,backup,release}=require('../scripts/publish-tg.cjs');
const {requireRoutes}=require('../scripts/package-pages.cjs');
const row={category:'Video',group:'P',video:true,code:'V700',url:'media/content/V700.mp4',
  poster:'media/content/V700.jpg',file:'V700_product.mp4',km:'ផលិតផល',en:'product',zh:'商品'};
const revision='1'.repeat(40),bytes=Buffer.from('0000ftypisom0000000');
const sha256=crypto.createHash('sha256').update(bytes).digest('hex');
const batch={[row.url]:sha256},routes={[row.url]:{sha256,revision}};
function sandbox(t){
  const d=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'loda-daily-')));
  t.after(()=>fs.rmSync(d,{recursive:true,force:true}));
  const file=(key,data)=>{const p=path.join(d,key);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data)};
  file('site/'+row.url,bytes);file('site/'+row.poster,'cover');
  file('TG Content Group/finished/episode.mp4',bytes);
  return d;
}
test('Daily TG selection skips existing videos, retired rows and tutorials. New clips must be named products',()=>{
  const media=[row,{...row,deleted:true},{...row,category:'Tutorial'},{video:false}];
  assert.deepEqual(additions({media},{}),[row]);
  assert.deepEqual(additions({media},routes),[]);
  for(const x of [{group:'L'},{zh:''},{file:'clip.mp4'},{poster:null}]){
    assert.throws(()=>additions({media:[{...row,...x}]},{}),/Review/);
  }
  assert.throws(()=>additions({media:[]},routes),/Missing/);
  assert.throws(()=>additions({media:[row,row]},{}),/Duplicate/);
});
test('Only reviewed TG source files and their matching exports pass the gate',t=>{
  const dir=sandbox(t);
  const rec={url:row.url,name:'TG Content Group/finished/episode.mp4',sha256,outputSha256:sha256};
  const check=(change={},known={})=>authorize(path.join(dir,'site'),dir,[row],[{...rec,...change}],known);
  assert.deepEqual(check(),batch);
  for(const name of ['视频/demo.mp4','TG Content Group/../outside.mp4','TG Content Group/外省招商/clip.mp4','TG Content Group/demo.png']){
    assert.throws(()=>check({name}),/Invalid/);
  }
  assert.throws(()=>check({sha256:'bad'}),/Source changed/);
  assert.throws(()=>check({outputSha256:'bad'}),/Duplicate/);
  assert.throws(()=>check({},{other:{sha256}}),/Duplicate/);
});
test('Backup writes only reviewed clips to a separate branch, reuses a retry and leaves the index alone',t=>{
  const d=sandbox(t),git=(...args)=>execFileSync('git',args,{cwd:d,encoding:'utf8'}).trim();
  git('init','-q');git('init','--bare','-q','origin.git');git('remote','add','origin',path.join(d,'origin.git'));
  git('add','--','site/'+row.poster);
  const first=backup(d,d,batch);
  assert.match(first,/^[0-9a-f]{40}$/);
  assert.equal(git('ls-tree','-r','--name-only',first),'site/'+row.url);
  assert.equal(git('diff','--cached','--name-only'),'site/'+row.poster);
  assert.equal(backup(d,d,batch),first);
  assert.throws(()=>backup(d,d,{[row.url]:'0'.repeat(64)}),/Export changed/);
  assert.equal(git('rev-parse','refs/remotes/origin/media/video-sources'),first);
  const secondKey='media/content/V701.mp4';
  fs.writeFileSync(path.join(d,'site',secondKey),bytes);
  const second=backup(d,d,{[secondKey]:sha256});
  assert.equal(git('rev-parse',second+'^'),first);
  assert.equal(git('ls-tree','-r','--name-only',second).split('\n').length,2);
  assert.equal(git('diff','--cached','--name-only'),'site/'+row.poster);
});
test('Publish only after backup readback and save routes only after primary readback. No traffic on empty runs',async()=>{
  const log=[];
  const ops={backup:()=>{log.push('backup');return revision},stage:()=>{log.push('stage');return {...routes,old:{}}},
    verify:async(delta,secondary)=>{assert.deepEqual(delta,routes);log.push(secondary?'read backup':'read primary')},
    deploy:()=>log.push('deploy'),save:()=>log.push('save')};
  await release({},ops);assert.deepEqual(log,[]);
  await release(batch,ops);assert.deepEqual(log,['backup','stage','read backup','deploy','read primary','save']);
  for(const failBackup of [true,false]){
    log.length=0;
    await assert.rejects(release(batch,{...ops,verify:async(_,secondary)=>{if(secondary===failBackup)throw Error('failed')}}),/failed/);
    assert.equal(log.includes('deploy'),!failBackup);assert(!log.includes('save'));
  }
  await assert.rejects(release(batch,{...ops,stage:()=>({})}),/changed/);
});
test('A production package fails closed on an unverified image or video but keeps profiles and tutorials local',()=>{
  const data={media:[row,{url:'post.jpg'},{category:'Agency Profile'},{video:true,category:'Tutorial'},{...row,deleted:true}]};
  const sets=[{images:[{url:'one.jpg'}],fixed:{url:'collage.jpg'}}];
  const all=[row.url,'post.jpg','one.jpg','collage.jpg'];
  requireRoutes(data,sets,new Set(all));
  for(const missing of all)assert.throws(()=>requireRoutes(data,sets,new Set(all.filter(f=>f!==missing))),/Missing verified/);
});
