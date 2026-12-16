const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const lib=require('../site/collections.js');
const root=path.join(__dirname,'../site');
const media=vm.runInNewContext(fs.readFileSync(path.join(root,'data.js'),'utf8')+';catalog.media');
const additions=media.filter(x=>x.url.startsWith('media/content/'));
test('all 559 source codes find their file including exact duplicates',()=>{
  assert.equal(additions.length,556);
  for(const [prefix,count] of [['A',99],['B',99],['C',99],['D',99],['E',99],['F',8],['V',56]]){
    for(let i=1;i<=count;i++){
      const code=prefix+String(i).padStart(2,'0');
      const items=lib.select(media,'all','all',code);
      assert.equal(items.length,1,code);
      assert.equal(items[0].video,prefix==='V');
    }
  }
});
test('full poster codes ignore title fragments and retain keyword search',()=>{
  assert.deepEqual(Array.from(lib.select(media,'Content Poster','all','d30'),x=>x.code),['D30']);
  assert.ok(lib.select(media,'Content Poster','all','Send 30').some(x=>x.code==='A99'));
  assert.equal(lib.select(media,'Content Poster','all','B88')[0].thumbnail,'media/content/thumbs/B88.webp');
});
test('localized material titles, files and video covers',()=>{
  for(const item of lib.select(media,'all','all','')){
    assert.match(lib.title(item,'km'),/[\u1780-\u17ff]/);
    assert.doesNotMatch(lib.title(item,'en'),/[\u1780-\u17ff\u4e00-\u9fff]/);
    for(const asset of [item.url,...(item.video?[item.poster]:[]),...(item.thumbnail?[item.thumbnail]:[])]){
      assert.ok(fs.statSync(path.join(root,asset)).size>0,asset);
    }
  }
});
test('Chinese search and titles preserve original codes and aliases',()=>{
  const item=lib.select(media,'Content Poster','L','C55')[0];
  const name=lib.translatedName(item,'zh');
  assert.match(name,/\p{Script=Han}/u);
  assert.equal(lib.title(item,'zh'),'C55 · '+name);
  assert.ok(lib.select(media,'Content Poster','L',name).includes(item));
  assert.match(lib.title(lib.select(media,'all','all','A86')[0],'zh'),/^A40 \/ A86 · /);
  assert.equal(lib.label('S','Video','zh'),'网购');
  assert.equal(lib.label('S','Content Poster','zh'),'网购 / 快递');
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

test('V56 shipping payment guide belongs to App tutorials only',()=>{
  const [guide]=lib.select(media,'Video ការប្រើប្រាស់ APP LODA','all','V56');
  assert.equal(guide.url,'media/content/V56.mp4');
  assert.equal(guide.poster,'media/content/V56.jpg');
  assert.equal(lib.select(media,'Video','all','V56').length,0);
});
