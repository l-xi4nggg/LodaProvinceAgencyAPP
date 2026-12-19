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

test('Facebook posts keep both FB-01 series separate and preserve image order and captions', () => {
  const ids = new Set(sets.map(post => post.id));
  assert.equal(ids.size, sets.length);
  assert.equal(sets.filter(post => post.images.length === 3).length, 24);
  assert.equal(sets.filter(post => post.images.length === 4).length, 2);
  const topics = {};
  for (const post of sets) {
    topics[post.topic] = (topics[post.topic] || 0) + 1;
    assert.match(post.id, /^(ST|LD)-\d\d$/);
    assert.equal(post.alias, 'FB-' + post.id.slice(-2));
    assert.ok(post.km && post.zh && post.en);
    assert.match(post.copy, /[\u1780-\u17ff]/);
    assert.doesNotMatch(post.copy, /[\u4e00-\u9fff]/);
    assert.equal(post.fixed.name, post.id + '-fixed.png');
    post.images.forEach((img, index) => assert.equal(img.name, post.id + '-0' + (index + 1) + '.png'));
  }
  assert.deepEqual(topics, {branches:5, shops:5, rates:2, plans:4, cod:4, people:2, life:2, tips:2});
  assert.deepEqual(Array.from(sets.filter(post => post.branch), post => post.branch), ['704','602','317','647','633']);
  for (let n=1; n<=20; n++) assert.ok(ids.has('ST-' + String(n).padStart(2, '0')));
  for (let n=1; n<=6; n++) assert.ok(ids.has('LD-0' + n));
});

test('All 106 full PNGs and small previews resolve under the Pages project directory', () => {
  assert.equal(allFiles.length,106);
  assert.equal(new Set(allFiles.map(f=>f.url)).size,106);
  for (const post of sets) {
    for (const file of [...post.images, post.fixed]) {
      assert.equal(file.url,'media/facebook/'+file.name);
      assert.equal(file.thumbnail,'media/facebook/thumbs/'+file.name.replace('.png','.webp'));
      const png = fs.readFileSync(path.join(__dirname,'..','site',file.url));
      assert.equal(png.length,file.size);
      assert.equal(png.readUInt32BE(0),0x89504e47);
      assert.equal(png.readUInt32BE(16),file===post.fixed ? post.dimension : 1080);
      assert.equal(png.readUInt32BE(20),file===post.fixed ? post.dimension : post.images.length===3 ? 1620 : 1080);
      const thumb=fs.readFileSync(path.join(__dirname,'..','site',file.thumbnail));
      assert.equal(thumb.toString('ascii',8,12),'WEBP');
    }
  }
  assert.ok(!site('data.js').includes('media/facebook/'));
  const html=site('index.html');
  for (const name of ['facebook-data.js','facebook.js','facebook.css']) assert.ok(html.includes('"'+name+'?v='));
  assert.ok(html.indexOf('src="facebook.js')<html.indexOf('src="app.js'));
});

test('Set downloads request one PNG per position and leave individual fallback links', () => {
  for (const post of [sets[0],sets.at(-1)]) {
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
