'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const pkg=require('../scripts/package-pages.cjs'),image=require('../site/image-host.js');
const {stage,eligible}=require('../scripts/pages-images.cjs');
const bytes=fs.readFileSync(path.join(__dirname,'../site/media/content/AA14.jpg'));
const hash=crypto.createHash('sha256').update(bytes).digest('hex');
const key='media/content/NEW.jpg',url=image.url(key,hash);
const media={category:'Content Poster',thumbnail:'media/content/thumbs/NEW.webp',url:key};
test('Only legacy posters may move out of the shared folder, never agency images',()=>{
  const old={category:'មុខទំនិញដែលអាចផុស',url:'media/571.webp'};
  const poster={...media,url:'media/615.webp'};
  const rows=[old,poster,{...poster,category:'Agency Profile'},{...media,url:'media/616.webp'},
    {...old,deleted:true},{...old,video:true},{...old,url:'media/../571.webp'}];
  assert.deepEqual(eligible({media:rows},[]),[old,poster]);
  const original=fs.readFileSync(path.join(__dirname,'../site',old.url));
  const digest=crypto.createHash('sha256').update(original).digest('hex');
  const routes={files:{[old.url]:digest},mirrors:{}};
  const {attach}=require('../scripts/pages-images.cjs');
  const dir=path.resolve(__dirname,'../site');
  assert.ok(attach(dir,{media:[old]},[],routes).has(old.url));
  assert.equal(old.hosted,image.url(old.url,digest));
  assert.throws(()=>attach(dir,{media:[{...old,category:'Agency Profile'}]},[],routes),/missing or retired/);
});
test('The V1 and V2 ZIP path uses verified mirrors, retries on the original host and respects cancellation',async t=>{
  const {fileFor}=require('../site/batch.js'),zip=require('../site/batch-zip.js');
  globalThis.ImageHost=image;
  t.after(()=>delete globalThis.ImageHost);
  const base='https://example.com/',entry=fileFor({url:key,mirror:url,bytes:bytes.length},base);
  const requests=[];
  let now=1000;
  t.mock.method(Date,'now',()=>now);
  let corrupt=false;
  const download=async(src,opts)=>{
    requests.push(src);
    assert.equal(opts.mode,src===url?'cors':'same-origin');
    const data=corrupt&&src===url?'wrong bytes':bytes;
    return new Response(data,{headers:{'content-type':'image/jpeg'}});
  };
  const fetch=t.mock.method(globalThis,'fetch',download);
  const cancelled=new AbortController();cancelled.abort();
  await assert.rejects(image.preferred(url,cancelled.signal),{name:'AbortError'});
  const active=new AbortController();
  fetch.mock.mockImplementationOnce((src,{signal})=>new Promise((resolve,reject)=>{
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  }));
  const pending=image.preferred(url,active.signal);
  active.abort();
  await assert.rejects(pending,{name:'AbortError'});
  const ok=await zip.create([entry]);
  assert.deepEqual(requests,[url]);
  corrupt=true;
  const recovered=await zip.create([entry]);
  assert.deepEqual(requests,[url,url,base+key]);
  assert.deepEqual(Buffer.from(await ok.arrayBuffer()),Buffer.from(await recovered.arrayBuffer()));
  await zip.create([entry]);
  assert.deepEqual(requests,[url,url,base+key,base+key]);
  now+=30001;
  corrupt=false;
  await zip.create([entry]);
  assert.deepEqual(requests,[url,url,base+key,base+key,url]);
});
test('Only verified hosted files leave the Pages artifact. Retain mirrors, sources, thumbnails and records',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'loda-cf-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const site=path.join(dir,'site'),out=path.join(dir,'out'),snapshot=path.join(dir,'snapshot');
  const legacy='media/content/OLD.jpg',part='media/facebook/SET-01.jpg';
  for(const file of [key,legacy,media.thumbnail,part,'404.html']){
    fs.mkdirSync(path.dirname(path.join(site,file)),{recursive:true});
    fs.writeFileSync(path.join(site,file),bytes);
  }
  const rows=[media,{...media,url:legacy}];
  const sets=[{images:[{url:part,thumbnail:media.thumbnail}],fixed:{url:'media/facebook/fixed.jpg'}}];
  fs.writeFileSync(path.join(site,'data.js'),'const catalog='+JSON.stringify({media:rows})+';');
  fs.writeFileSync(path.join(site,'facebook-data.js'),'window.LodaPhotoSets = '+JSON.stringify(sets)+';');
  const routes={files:{[key]:hash,[part]:hash},mirrors:{[legacy]:hash}};
  assert.equal(stage(site,routes,snapshot),3);
  assert.match(fs.readFileSync(path.join(snapshot,'_headers'),'utf8'),/Access-Control-Allow-Origin: \*/);
  assert.deepEqual(fs.readFileSync(path.join(snapshot,new URL(url).pathname)),bytes);
  pkg(site,out,routes);
  for(const f of [key,part]){assert(!fs.existsSync(path.join(out,f)));assert(fs.existsSync(path.join(site,f)))}
  for(const f of [legacy,media.thumbnail,'404.html'])assert(fs.existsSync(path.join(out,f)));
  const [a,b]=JSON.parse(fs.readFileSync(path.join(out,'data.js'),'utf8').trim().slice(14,-1)).media;
  assert.deepEqual([a.hosted,a.url,a.bytes,b.mirror,b.hosted],[url,key,bytes.length,image.url(legacy,hash),undefined]);
  assert(fs.readFileSync(path.join(out,'facebook-data.js'),'utf8').includes(image.url(part,hash)));
  assert.throws(()=>stage(site,{files:{[key]:'0'.repeat(64)}},snapshot),/changed/);
  assert.throws(()=>stage(site,{files:{'media/content/../secret.jpg':hash}},snapshot),/Unexpected/);
  assert.deepEqual(eligible({media:[{...media,deleted:true},{...media,video:true},{...media,category:'Agency Profile'}]},[]),[]);
});
test('Image downloads reject arbitrary domains, redirects, error HTML and changed bytes',async t=>{
  for(const bad of [url+'?other',url.replace('dev/','dev.example/'),url.replace('https','http'),url.replace(hash,'..'),url.replace('.jpg','.js')])
    assert.equal(image.isHosted(bad),false);
  const reply=(data,type='image/jpeg')=>new Response(data,{headers:{'content-type':type}});
  const fetch=t.mock.method(globalThis,'fetch',async(src,options)=>{
    assert.equal(src,url);assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
    assert.equal(options.mode,'cors');return reply(bytes);
  });
  assert.equal((await image.load(url)).size,bytes.length);
  fetch.mock.mockImplementationOnce(async()=>new Response('',{status:503}));
  assert.equal((await image.load(url)).size,bytes.length);
  await assert.rejects(image.load(url+'?wrong'),/Unknown/);
  fetch.mock.mockImplementation(async()=>reply('bad','text/html'));
  await assert.rejects(image.load(url),/Invalid/);
  fetch.mock.mockImplementation(async()=>reply('bad'));
  await assert.rejects(image.load(url),/checksum/);
});
test('V1 and V2 batches permit the exact image origin and still reject mismatches',async t=>{
  globalThis.ImageHost=image;
  t.after(()=>delete globalThis.ImageHost);
  t.mock.method(globalThis,'fetch',async()=>new Response(bytes,{headers:{'content-type':'image/jpeg'}}));
  const {fileFor}=require('../site/batch.js'),zip=require('../site/batch-zip.js');
  const base='https://example.com/';
  const entry=fileFor({url,bytes:bytes.length,file:'NEW.jpg'},base);
  assert.equal(entry.url,url);
  assert.equal(fileFor({url:url.replace('images.pages.dev','other.pages.dev')},base),null);
  assert.ok((await zip.create([entry],{})).size>bytes.length);
  await assert.rejects(zip.create([{...entry,size:1}],{}),/Incomplete/);
});
