const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const site = name => fs.readFileSync(path.join(__dirname, '..', 'site', name), 'utf8');
const window = {};
vm.runInNewContext(site('facebook-data.js'), {window});
const sets = window.LodaPhotoSets;
const allFiles = sets.flatMap(post => [...post.images, post.fixed]);

test('Facebook posts keep all FB-01 series separate and preserve image order and captions', () => {
  const ids = new Set(sets.map(post => post.id));
  assert.equal(ids.size, sets.length);
  assert.equal(sets.filter(post => post.images.length === 3).length, 688);
  assert.equal(sets.filter(post => post.images.length === 4).length, 687);
  assert.equal(sets.filter(post=>post.images.length===5).length,296);
  assert.equal(sets.length,1671);
  assert.equal(sets.filter(x=>x.artworkLang==="km").length,1202);
  assert.ok(sets.slice(0,1202).every(x=>x.artworkLang==="km"));
  for(let i=1;i<=160;i++)assert.ok(ids.has('AGCY-'+String(i).padStart(3,'0')));
  const topics = {};
  for (const post of sets) {
    if(/^(ST|LD)-/.test(post.id))topics[post.topic] = (topics[post.topic] || 0) + 1;
    assert.match(post.id, /^(?:(?:ST|LD|KH[234]|(?:KM-)?[A-E][345])-\d\d|KH-STEP-[A-D]|F[12]-(?:0[1-9]|[1-3][0-9]|40)|AGRV-(?:0[1-9]|[1-3][0-9]|4[0-5])|AGCY-(?:00[1-9]|0[1-9]\d|1[0-5]\d|160)|NY27-(?:0[1-9]|1[0-7])|CN-[A-IS]\d\d|(?:SHOP|RELAY)-[WF]\d\d|SEA-[PBLCH]0[1-3]|VC-[AB]\d\d|POST-[AB]0[1-5]|QA-Z\d\d[A-E]|ASK-[A-F][345]|(?:LOC|BIZ[12])-[A-E][345]-\d\d)$/);
    assert.equal(post.alias, post.artworkLang==='zh'||/^(AGRV|F[12]|AGCY|KM|SHOP|RELAY|SEA|VC|POST|QA|KH|ASK|LOC|NY27|BIZ[12])-/.test(post.id)?post.id:'FB-' + post.id.slice(-2));
    assert.ok(post.km && post.zh && post.en);
    if(post.artworkLang==="zh")assert.match(post.copy,/[一-龥]/);else{
    assert.match(post.copy, /[\u1780-\u17ff]/);
    assert.doesNotMatch(post.copy, /[\u4e00-\u9fff]/);
    }
    const ext=/^(ST|LD)-/.test(post.id)?'.png':'.jpg';
    assert.equal(post.fixed.name, post.id + '-fixed'+ext);
    post.images.forEach((img, index) => assert.equal(img.name, post.id + '-0' + (index + 1) + ext));
  }
  assert.deepEqual(topics, {branches:5, shops:5, rates:2, plans:4, cod:4, people:2, life:2, tips:2});
  assert.deepEqual(Array.from(sets.filter(post => post.branch), post => post.branch), ['704','602','317','647','633']);
  for (let n=1; n<=20; n++) assert.ok(ids.has('ST-' + String(n).padStart(2, '0')));
  for (let n=1; n<=6; n++) assert.ok(ids.has('LD-0' + n));
});

test('All group images and small previews resolve under the Pages project directory', () => {
  assert.equal(allFiles.length,7963);
  assert.equal(new Set(allFiles.map(f=>f.url)).size,7963);
  for (const post of sets) {
    for (const file of [...post.images, post.fixed]) {
      assert.equal(file.url,'media/facebook/'+file.name);
      assert.equal(file.thumbnail,'media/facebook/thumbs/'+file.name.replace(/\.(png|jpg)$/,'.webp'));
      const png = fs.readFileSync(path.join(__dirname,'..','site',file.url));
      assert.equal(png.length,file.size);
      if(file.name.endsWith('.jpg')){
        assert.equal(png.readUInt16BE(0),0xffd8);
        if(file===post.fixed && /^(KM|CN|SHOP|RELAY|SEA|VC|POST|QA|KH|ASK|LOC|NY27|BIZ[12])-/.test(post.id))assert.ok(Math.min(file.width,file.height)>=540);
        else assert.ok(file.width>=1080 && file.height>=900);
      }else{
      assert.equal(png.readUInt32BE(0),0x89504e47);
      assert.equal(png.readUInt32BE(16),file===post.fixed ? post.dimension : 1080);
      assert.equal(png.readUInt32BE(20),file===post.fixed ? post.dimension : post.images.length===3 ? 1620 : 1080);
      }
      const thumb=fs.readFileSync(path.join(__dirname,'..','site',file.thumbnail));
      assert.equal(thumb.toString('ascii',8,12),'WEBP');
    }
  }
  assert.ok(!site('data.js').includes('media/facebook/'));
  const html=site('../tests/fixtures/library-v1.html');
  for (const name of ['facebook-data.js','facebook.js','facebook.css']) assert.ok(html.includes('"'+name+'?v='));
  assert.ok(html.indexOf('src="facebook.js')<html.indexOf('src="app.js'));
});

test('Set downloads request one image per position and leave individual fallback links', () => {
  for (const post of [sets.find(x=>x.id==='ST-01'),sets.find(x=>x.id==='LD-05'),sets.at(-1)]) {
    const requested=[],queue=[];
    function element(tag) {
      return {tag,children:[],dataset:{},append(...children){this.children.push(...children)},
        prepend(...children){this.children.unshift(...children)},setAttribute(k,v){this[k]=v},
        replaceChildren(...children){this.children=children},showModal(){this.open=true},
        click(){if(this.tag==='a')requested.push(this.download);else this.onclick()}};
    }
    const picker=element('dialog');
    const context={window:{LodaPhotoSets:[post],LodaUI:{lang:'zh',t:k=>k}},URL,location:{href:'https://example.org/LODA/'},
      document:{createElement:element,getElementById:id=>id==='fbDownloads'?picker:element('section')},
      setTimeout:fn=>queue.push(fn),clearTimeout(){}};
    const src=site('facebook.js');
    assert.doesNotMatch(src,/LodaZip|\.zip\b/i);
    vm.runInNewContext(src,context);
    const app=context.window.LodaFacebook({});
    app.saveSet(post);
    assert.deepEqual(requested,[post.images[0].name]);
    while(queue.length)queue.shift()();
    assert.deepEqual(requested,Array.from(post.images, f=>f.name));
    assert.ok(picker.open);
    assert.deepEqual(picker.children[2].children.map(link=>link.href),Array.from(post.images,f=>f.url));
  }
});

test('Facebook collage links are removed and the set size excludes the preview', () => {
  const source=site('facebook.js');
  assert.doesNotMatch(source,/fb-fixed|下载拼图|Save collage/);
  assert.ok(source.includes("fileSize=i.images.reduce"));
  assert.ok(source.includes("const single=mode==='parts'?imageLink"));
  assert.ok(site('app.js').includes("download.hidden=!!item.previewOnly"));
});
test('Language, business and size facets cover every Facebook set exactly once',()=>{
 const groups={km:{local:442,shopping:294,express:269,policy:187,live:5,ecommerce:5},zh:{local:105,shopping:114,express:186,live:16,ecommerce:16,policy:32}};
 for(const [language,lines] of Object.entries(groups)){
  for(const [service,n] of Object.entries(lines)){
   const matching=sets.filter(i=>i.artworkLang===language&&i.business===service);
   assert.equal(matching.length,n);
   for(const i of matching){
     const size=i.id.match(/^(?:(?:KM|LOC|BIZ[12])-)?[A-E]([345])-/);
     if(size)assert.equal(i.images.length,Number(size[1]),i.id);
     else assert.ok(/^(?:ST|LD|KH[234])-/.test(i.id)?[3,4].includes(i.images.length):[3,4,5].includes(i.images.length));
   }
  }
 }
});

test('Policy posts keep one business and all applicable topics, with no duplicate sets',()=>{
 const rows=sets.filter(p=>p.business==='policy');
 assert.equal(rows.length,219);
 assert.equal(new Set(rows.map(p=>p.id)).size,219);
 assert.ok(sets.every(p=>!!p.policyTopics===(p.business==='policy')));
 const buckets={welcome:86,referral:86,fragile:26,restricted:31,guide:50};
 for(const [key,n] of Object.entries(buckets)){
  assert.equal(rows.filter(p=>p.policyTopics.includes(key)).length,n,key);
 }
 for(const p of rows){
  assert.ok(p.policyTopics.length&&p.policyTopics.every(k=>Object.hasOwn(buckets,k)));
  if(/^(?:VC|POST)-/.test(p.id))assert.deepEqual(Array.from(p.policyTopics),['welcome','referral']);
  else assert.equal(p.policyTopics.length,1);
 }
 assert.ok(sets.filter(p=>p.id.startsWith('SHOP-W')).every(p=>p.policyTopics?.includes('welcome')));
 assert.ok(sets.filter(p=>p.id.startsWith('SHOP-F')).every(p=>p.policyTopics?.includes('referral')));
 for(const id of ['KH3-49','B5-09','KM-B4-13'])assert.ok(rows.find(p=>p.id===id).policyTopics.includes('fragile'));
 for(const id of ['LD-03','KM-A3-14','A4-01'])assert.ok(rows.find(p=>p.id===id).policyTopics.includes('guide'));
 for(const id of ['CN-F09','KH3-16','KM-B3-23','B5-06'])assert.ok(!rows.some(p=>p.id===id));
});

test('Khmer referral, welcome and special sea freight sets keep their own IDs and posting order', () => {
  const byId = new Map(sets.map(post => [post.id, post]));
  const batch = [];
  for (const series of 'WFPBLCH') {
    const relay = series === 'W' || series === 'F';
    const topic = series === 'W' ? 'welcome' : series === 'F' ? 'referral' : 'restricted';
    for (let n = 1; n <= (relay ? 10 : 3); n++) {
      const key = series + String(n).padStart(2, '0');
      const post = byId.get((relay ? 'RELAY-' : 'SEA-') + key);
      assert.equal(post.business, 'policy');
      assert.equal(post.artworkLang, 'km');
      assert.deepEqual(Array.from(post.policyTopics), [topic]);
      assert.equal(post.images.length, (relay ? series === 'W' : n === 3) ? 4 : 3);
      assert.ok(Number.isFinite(Date.parse(post.publishedAt)));
      if (relay) assert.notEqual(post.copy, byId.get('SHOP-' + key).copy);
      batch.push(post);
    }
  }
  assert.equal(new Set(batch.map(post => post.copy)).size, 35);
  assert.equal(batch.flatMap(post => post.images).length, 120);
});

test('Facebook sets sort by publication without reordering same-batch sets or their photos', () => {
  const {sortMedia} = require('../site/collections.js');
  assert.ok(sets.every(post => Number.isFinite(Date.parse(post.publishedAt))));
  const original = JSON.stringify(sets);
  for (const order of ['newest','oldest']) {
    const sorted = sortMedia(sets, order, 'km');
    const direction = order === 'newest' ? -1 : 1;
    for (let i=1; i<sorted.length; i++) {
      const prev = sorted[i-1], next = sorted[i];
      const diff = Date.parse(next.publishedAt) - Date.parse(prev.publishedAt);
      assert.ok(diff * direction >= 0);
      if (!diff) assert.ok(sets.indexOf(prev) < sets.indexOf(next));
    }
  }
  assert.equal(JSON.stringify(sets), original);
});

test('Facebook sorting uses visible set IDs, localized titles and artwork language', () => {
  const {sortMedia} = require('../site/collections.js');
  const sample = [
    {id:'KM-A3-10', alias:'FB-01', zh:'丙', en:'A', km:'ខ', artworkLang:'km'},
    {id:'KM-A3-2', alias:'FB-02', zh:'丁', en:'B', km:'ក', artworkLang:'zh'}
  ];
  const first = (order,lang) => sortMedia(sample,order,lang)[0].id;
  assert.equal(first('az','zh'), 'KM-A3-2');
  assert.equal(first('za','km'), 'KM-A3-10');
  assert.equal(first('title','km'), 'KM-A3-2');
  assert.equal(first('title','en'), 'KM-A3-10');
  assert.equal(first('km','zh'), 'KM-A3-10');
  assert.equal(first('zh','km'), 'KM-A3-2');
  assert.equal(sample[0].id,'KM-A3-10');
});
