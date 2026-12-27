'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {attach}=require('../scripts/pages-videos.cjs');
const host=require('../site/image-host.js');
const site=path.join(__dirname,'../site');
const file='media/content/V135.mp4';
const revision='1'.repeat(40);
const bytes=b=>crypto.createHash('sha256').update(b).digest('hex');
const sha256=bytes(fs.readFileSync(path.join(site,file)));
const source=host.videoURL(file,sha256);
const backup=host.videoBackup(source,revision);

test('Only active public clips can move and retain their original paths, thumbnails and revision',()=>{
  const catalog=JSON.parse(fs.readFileSync(path.join(site,'data.js'),'utf8').trim().slice(14,-1));
  const clip=catalog.media.find(x=>x.url===file),guide=catalog.media.find(x=>x.code==='V85');
  const manifest={[file]:{sha256,revision}};
  const omitted=attach(site,{media:[clip,guide]},manifest);
  assert.deepEqual([...omitted],[file]);
  assert.equal(clip.hosted,source);
  assert.equal(clip.videoRevision,revision);
  assert.equal(clip.url,file);
  assert.equal(guide.hosted,undefined);
  for(const row of [{...clip,deleted:true},{...clip,category:guide.category},{...clip,video:false}]){
    assert.throws(()=>attach(site,{media:[row]},manifest),/retired/);
  }
  assert.throws(()=>attach(site,{media:[clip]},{[file]:{revision,sha256:'0'.repeat(64)}}),/changed/);
  assert.throws(()=>attach(site,{media:[clip]},{[file]:{revision:'main',sha256}}),/revision/);
  assert.throws(()=>attach(site,{media:[{...clip,poster:''}]},manifest),/poster/);
});
test('No arbitrary media domains, paths or mutable fallback versions',()=>{
  assert.ok(host.isHosted(source));
  assert.equal(backup,'https://raw.githubusercontent.com/l-xi4nggg/LodaProvinceAgencyAPP/'+revision+'/site/media/content/V135.mp4?sha256='+sha256);
  for(const bad of ['main','../../other',revision+'1',null])assert.equal(host.videoBackup(source,bad),'');
  for(const bad of [source+'?x=1',source.replace('.web.app','.web.app.example'),source.replace('/V135','/../V135'),backup]){
    assert.ok(!host.isHosted(bad));
    assert.equal(host.videoBackup(bad,revision),'');
  }
  assert.throws(()=>host.videoURL('media/content/../V135.mp4',sha256));
});
test('Video downloads verify both hosts, preserve MP4 MIME type and honor cancellation',async t=>{
  const b=Buffer.from('test bytes'),url=host.videoURL(file,bytes(b)),fallback=host.videoBackup(url,revision);
  const calls=[];
  let bad=false;
  t.mock.method(globalThis,'fetch',async (u,options)=>{
    calls.push(u);
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'error');
    if(u===url)return new Response('unavailable',{status:503});
    return new Response(bad?'corrupt':b,{headers:{'Content-Type':'application/octet-stream'}});
  });
  const ctrl=new AbortController();
  const blob=await host.load(url,ctrl.signal,revision);
  assert.equal(blob.type,'video/mp4');
  assert.equal(await blob.text(),b.toString());
  assert.deepEqual(calls,[url,fallback]);
  bad=true;
  await assert.rejects(host.load(url,ctrl.signal,revision),/checksum/);
  ctrl.abort();
  await assert.rejects(host.load(url,ctrl.signal,revision),{name:'AbortError'});
  assert.deepEqual(calls,[url,fallback,url,fallback]);
});
test('The public package excludes V1 scripts but keeps shared media, maps and freight',()=>{
  const entry=fs.readFileSync(path.join(site,'index.html'),'utf8');
  assert.match(entry,/src="shared.js"/);
  assert.match(entry,/id="sharedFrame"/);
  assert.match(entry,/id="branchSearch"/);
  assert.match(entry,/id="freight"/);
  assert.doesNotMatch(entry,/src="(?:app|facebook|batch)\.js"/);
  const client=fs.readFileSync(path.join(site,'v2/app.js'),'utf8');
  assert.doesNotMatch(client,/version=v1|'version','v1'/);
  assert.match(client,/videoBackup/);
});
