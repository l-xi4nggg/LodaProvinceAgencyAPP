const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const lib=require('../site/collections.js');
const root=path.join(__dirname,'../site');
const media=vm.runInNewContext(fs.readFileSync(path.join(root,'data.js'),'utf8')+';catalog.media');
const additions=media.filter(x=>x.url.startsWith('media/content/'));
test('all 236 source codes find their file including exact duplicates',()=>{
  assert.equal(additions.length,233);
  for(const [prefix,count] of [['A',99],['B',87],['V',50]]){
    for(let i=1;i<=count;i++){
      const code=prefix+String(i).padStart(2,'0');
      const items=lib.select(additions,'all','all',code);
      assert.equal(items.length,1,code);
      assert.equal(items[0].video,prefix==='V');
    }
  }
});
test('localized material titles, files and video covers',()=>{
  for(const item of lib.select(media,'all','all','')){
    assert.match(lib.title(item,'km'),/[\u1780-\u17ff]/);
    assert.doesNotMatch(lib.title(item,'en'),/[\u1780-\u17ff\u4e00-\u9fff]/);
    for(const asset of [item.url,...(item.video?[item.poster]:[])]){
      assert.ok(fs.statSync(path.join(root,asset)).size>0,asset);
    }
  }
});
test('poster and video groups are disjoint and complete',()=>{
  for(const category of ['Content Poster','Video','all']){
    const all=lib.select(media,category,'all','');
    const groups=lib.sections(category).slice(1).flatMap(g=>lib.select(media,category,g,''));
    assert.equal(groups.length,all.length);
    assert.equal(new Set(groups).size,all.length);
    if(category!=='all')assert.ok(all.every(x=>x.video===(category==='Video')));
  }
  assert.ok(lib.select(media,'all','D','').every(x=>!x.video));
  assert.equal(lib.select(media,'Content Poster','D','A01').length,0);
  assert.equal(lib.select(media,'Video','P','V07').length,1);
  assert.equal(lib.select(media,'all','all','A86')[0].code,'A40');
});
