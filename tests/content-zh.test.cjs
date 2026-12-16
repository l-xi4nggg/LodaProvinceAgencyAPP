const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const contentTitleZh=require('../site/content-zh.js');
const source=file=>fs.readFileSync(path.join(__dirname,'../site',file),'utf8');
const media=vm.runInNewContext(source('data.js')+';catalog.media');
const captions=vm.runInNewContext(source('captions.js')+';captionLibrary');

test('Chinese title coverage stays at the launch baseline and preserves prices',()=>{
  const prices=s=>s.match(/\$\d+(?:\.\d+)?/g)||[];
  // New imports can use their original title until translated.
  const translated=items=>items.filter(item=>item.en&&item.km&&/\p{Script=Han}/u.test(contentTitleZh(item)));
  const assets=translated(media), posts=translated(captions);
  assert.ok(assets.length>=631);
  assert.ok(posts.length>=12);
  for(const item of [...assets,...posts]){
    const title=contentTitleZh(Object.freeze(item));
    assert.deepEqual(prices(title),prices(item.en),item.code);
  }
});

test('translated titles do not alter codes, original caption copy or profile names',()=>{
  const lookup=vm.runInNewContext(source('content-zh.js')+';contentTitleZh');
  assert.match(lookup(media.find(item=>item.code==='C44')),/30 件.*套餐/);
  assert.equal(lookup(media.find(item=>item.code==='C55')),'COD 货款 24 小时内结算');
  assert.equal(lookup(media.find(item=>item.code==='A99')),'$10 寄 30 件');
  assert.equal(lookup(media.find(item=>item.code==='V56')),'如何在 LODA App 支付运费');
  const original=captions.find(item=>item.code==='CAP01');
  const caption={...original};
  assert.equal(lookup(caption),'全国包裹配送');
  assert.deepEqual(caption,{...original});
  for(const profile of media.filter(item=>item.category==='Agency Profile')){
    assert.equal(lookup(profile),profile.name);
  }
});

test('custom and new titles use explicit Chinese first and fall back to source text safely',()=>{
  assert.equal(contentTitleZh({en:'Local delivery',zh:'本地寄件'}),'本地寄件');
  assert.equal(contentTitleZh({en:'New item',km:'ថ្មី'}),'New item');
  assert.equal(contentTitleZh({km:'ថ្មី'}),'ថ្មី');
  assert.equal(contentTitleZh({en:'constructor'}),'constructor');
  assert.equal(contentTitleZh({}),'');
});
