'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../site/v2');
const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
function loadGuide(lang='km'){
  const env=vm.createContext({LodaLocale:{lang,t:k=>k},icon:()=>''});
  for(const file of ['guide/steps.js','guide/guide-shots.js','guide/guide.js']){
    vm.runInContext(read(file),env,{filename:file});
  }
  return vm.runInContext('({steps:GuideSteps,shots:GuideShots,guide:LibraryGuide})',env);
}
test('V2 guide loads in order and preserves both a numbered URL and the flowchart',()=>{
  const html=read('index.html');
  let offset=0;
  for(const file of ['guide/steps.js','guide/guide-shots.js','guide/guide.js','app.js']){
    const pos=html.indexOf('src="v2/'+file+'" defer');
    assert.ok(pos>offset,file);
    offset=pos;
  }
  const {guide}=loadGuide();
  assert.equal(guide.count,17);
  assert.equal(guide.parse('map'),'map');
  assert.equal(guide.parse('8'),7);
  assert.equal(guide.key(guide.parse('08')),'08');
  assert.match(guide.tools('map',7),/data-lesson="08"/);
  for(const invalid of ['-1','0',null,'undefined','18','1.2','toString','<script>'])assert.equal(guide.parse(invalid),0);
});
test('Each step has Khmer, Chinese and English instructions and a matching printable page',()=>{
  const {steps}=loadGuide();
  const check=words=>{
    assert.equal(words.length,3);
    assert.match(words[0],/[\u1780-\u17ff]/);
    assert.match(words[1],/[\u4e00-\u9fff]/);
    assert.match(words[2],/[A-Za-z]/);
    words.forEach(s=>assert.doesNotMatch(s,/[<>]|undefined|@gmail|https?:/i));
  };
  assert.equal(new Set(steps.map(s=>s.id)).size,17);
  for(const step of steps){
    check(step.title);check(step.tip);
    for(const {notes} of step.frames)for(const [,,words] of notes)check(words);
  }
  for(const [index,lang] of ['km','zh','en'].entries()){
    const {guide}=loadGuide(lang);
    const print=guide.printPages();
    assert.equal(print.match(/class="print-step"/g).length,steps.length);
    steps.forEach((s,i)=>{
      const markup=guide.chapter(i);
      assert.ok(markup.includes(s.title[index]));
      assert.ok(markup.includes(s.tip[index])&&print.includes(s.tip[index]));
      assert.equal(markup.match(/aria-current="step"/g).length,1);
      assert.equal(markup.match(/class="guide-image"/g).length,s.frames.length);
      assert.doesNotMatch(markup,/undefined|NaN/);
    });
  }
  assert.match(steps.find(s=>s.id==='login').frames[1].notes[0][2][0],/ភ្ជាប់គណនីជាមួយ Google/);
  assert.match(steps.find(s=>s.id==='editions').tip[1],/核实/);
});
test('Every numbered tap maps to a bounded target in a local Khmer phone capture',()=>{
  const {steps,shots}=loadGuide();
  const files=new Set();
  for(const step of steps){
    for(const {shot,notes} of step.frames){
      const [id,...boxes]=shots[shot];
      assert.equal(notes.length,boxes.length,shot);
      assert.match(id,/^\d\d[bc]?$/);
      files.add(id+'.jpg');
      boxes.forEach(([x,y,w,h],n)=>{
        assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=390&&y+h<=844,shot);
        const [cx,cy]=notes[n];
        assert.ok(cx>=22&&cx<=368&&cy>=22&&cy<=822,shot);
        const distance=Math.hypot(Math.max(x-cx,0,cx-x-w),Math.max(y-cy,0,cy-y-h));
        assert.ok(distance>45,shot);
      });
    }
  }
  assert.deepEqual([...files].sort(),fs.readdirSync(path.join(dir,'guide')).filter(s=>s.endsWith('.jpg')).sort());
  for(const file of files){
    const jpg=fs.readFileSync(path.join(dir,'guide',file));
    assert.equal(jpg.readUInt16BE(0),0xffd8);
    assert.equal(jpg.readUInt16BE(jpg.length-2),0xffd9);
  }
});
