const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../site/analytics.js'),'utf8');
function setup(origin = 'https://l-xi4nggg.github.io',view = 'videos') {
  const window = {};
  const document = { referrer:'', createElement:()=>({}), head:{append(){}},
    addEventListener(type,fn){ window[type]=fn; } };
  vm.runInNewContext(source,{window,document,URLSearchParams,
    location:new URL(origin+'/LodaProvinceAgencyAPP/?view='+view+'&q=private')});
  return window;
}
test('Local previews never load Google Analytics',()=>{
  assert.equal(setup('http://127.0.0.1:4173').dataLayer,undefined);
});
test('Facebook covers still contribute to poster download totals once',()=>{
  const w=setup(undefined,'covers');
  w.trackAssetDownload('single',1);
  const events=w.dataLayer.filter(e=>e[1]==='asset_download');
  assert.equal(events.length,1);
  assert.equal(events[0][2].asset_type,'posters');
});
test('Download requests omit search text and ignore generated clicks',()=>{
  const w=setup();
  const target={closest:s=>s==='a[download]'};
  w.click({target,isTrusted:true});
  w.trackAssetDownload('set',4);
  w.click({target,isTrusted:false});
  w.trackAssetDownload('batch',20);
  const events=w.dataLayer.filter(e=>e[1]==='asset_download');
  assert.equal(JSON.stringify(events.map(e=>[e[2].download_mode,e[2].item_count])),
    JSON.stringify([['single',1],['set',4],['batch',20]]));
  assert.equal(events[0][2].asset_type,'videos');
  assert.ok(!JSON.stringify(w.dataLayer).includes('private'));
});
