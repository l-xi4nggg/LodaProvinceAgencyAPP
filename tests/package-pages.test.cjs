const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const packagePages=require('../scripts/package-pages.cjs');

test('Pages omits retired videos and their private covers while keeping shared files and all sources',t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'loda-pages-'));
 t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
 const site=path.join(tmp,'site'),output=path.join(tmp,'published');
 fs.mkdirSync(path.join(site,'media'),{recursive:true});
 const media=[
  {video:true,url:'media/old.mp4',poster:'media/old.jpg',deleted:true},
  {video:true,url:'media/older.mov',poster:'media/shared.jpg',deleted:true},
  {video:true,url:'media/current.mp4',poster:'media/shared.jpg'},
  {video:false,url:'media/poster.jpg'}
 ];
 const data='const catalog='+JSON.stringify({media,branches:[{code:1}]})+';\n';
 fs.writeFileSync(path.join(site,'data.js'),data);
 for(const file of ['404.html',...media.flatMap(m=>[m.url,m.poster].filter(Boolean))]){
  fs.writeFileSync(path.join(site,file),file);
 }
 packagePages(site,output);
 assert.equal(fs.readFileSync(path.join(site,'data.js'),'utf8'),data);
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(output,'data.js'),'utf8').trim().slice(14,-1)),
  {media:media.slice(2).map(item=>({...item,bytes:Buffer.byteLength(item.url)})),branches:[{code:1}]});
 for(const file of ['media/old.mp4','media/older.mov','media/old.jpg']){
  assert.ok(fs.existsSync(path.join(site,file)));
  assert.ok(!fs.existsSync(path.join(output,file)));
 }
 for(const file of ['404.html','media/current.mp4','media/shared.jpg','media/poster.jpg']){
  assert.equal(fs.readFileSync(path.join(output,file),'utf8'),file);
 }
 assert.throws(()=>packagePages(site,output),/already exists/);
});
