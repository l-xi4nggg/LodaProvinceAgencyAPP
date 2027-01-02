const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const geo=require('../site/map/data/branches.json'),api=require('../site/branch-data.js');
const rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../site/data.js'),'utf8')+';catalog').branches;
const all=api.join(geo,rows);
test('all source locations are retained and IDs are unique',()=>{
 assert.equal(geo.length,619);
 assert.equal(all.filter(x=>x.region_type==='pp').length,53);
 assert.equal(new Set(all.map(x=>x.id)).size,all.length);
 for(const g of geo)assert.ok(all.some(b=>b.id===g.id));
 assert.equal(new Set(all.map(x=>x.province_zh)).size,25);
});
test('reviewed navigation links open the exact verified pin in both map and catalog',()=>{
 const reviewed=[
  ['15','13.354694,103.863417'],
  ['43','12.249222,104.664833'],
  ['121','11.509173,105.053315'],
  ['144','12.073028,106.419111'],
  ['220','11.110778,104.821917'],
  ['241','11.802331,106.120545'],
  ['321','10.995014,104.974840'],
  ['518','10.584617,103.765564'],
  ['534','13.491468,104.023535'],
  ['543','11.501409,104.739933'],
  ['681','10.645029,104.263221'],
  ['706','11.334472,104.653289'],
  ['746','12.037071,105.724382'],
 ];
 for(const [code,point] of reviewed){
  const pin=geo.find(b=>b.code===code);
  const profile=rows.find(b=>b.code===code);
  const [result]=all.filter(b=>api.matches(b,code));
  assert.equal(result.id,'prov-'+code);
  assert.equal([pin.lat,pin.lon].map(v=>v.toFixed(6)).join(','),point);
  assert.equal([result.lat,result.lon].map(v=>v.toFixed(6)).join(','),point);
  assert.equal(profile.map,pin.maps_url);
  assert.equal(result.maps_url,pin.maps_url);
  const url=new URL(result.maps_url);
  assert.equal(url.origin,'https://maps.google.com');
  assert.equal(url.searchParams.get('q'),point);
  assert.equal(url.searchParams.get('ll'),point);
 }
});
test('relocated branch uses its new position without the old storefront',()=>{
 const branch=all.find(x=>x.code==='612');
 assert.equal(branch.salesman,'ឃុំកកោះ-548');
 assert.ok(!branch.image);
 assert.deepEqual([branch.lat,branch.lon],[12.628228,104.989925]);
 assert.equal(new URL(branch.maps_url).searchParams.get('q'),'12.628228,104.989925');
 assert.equal(all.filter(x=>x.code==='479').length,1);
});
test('new and relocated branches have one searchable entry, a valid pin and navigation',()=>{
 for(const code of ['392','457','565','612',...Array.from({length:26},(_,i)=>String(756+i))]){
  const results=all.filter(b=>api.matches(b,code));
  assert.equal(results.length,1,code);
  const [b]=results;
  assert.equal(b.id,'prov-'+code);
  assert.ok(b.lat>10&&b.lat<15&&b.lon>102&&b.lon<108,code);
  assert.match(b.maps_url,/^https:\/\/(?:maps\.app\.goo\.gl|(?:maps|www)\.google\.com)\//);
  assert.ok(b.name_zh&&b.name_km&&b.province_en&&b.phone&&b.salesman&&b.avatar,code);
 }
});
test('replacement 769 and new branches 770–781 have the right profiles and map targets',()=>{
 const index=api.profileIndex(rows);
 const profiles=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../site/data.js'),'utf8')+';catalog.media').filter(m=>m.category==='Agency Profile');
 for(const [code,suffix,lat,lon] of [['769','704',12.439503,104.461972],['770','705',12.277711,105.794113],['771','706',13.954657,103.573998],['772','707',11.743497,105.408216],['773','708',14.161588,103.284795],['774','709',13.339212,103.896485],['775','710',11.27338,104.207158],['776','711',13.470122,104.218638],['777','712',12.15902,105.661951],['778','713',10.956456,105.917173],['779','714',13.070674,103.210398],['780','715',12.476774,105.997788],['781','716',10.447374,104.436813]]){
   const branches=all.filter(b=>b.salesman?.endsWith('-'+suffix));
   assert.equal(branches.length,1,code);
   const [b]=branches;
   assert.deepEqual([b.code,b.lat,b.lon],[code,lat,lon]);
   assert.equal(new URL(b.maps_url).searchParams.get('q'),lat+','+lon);
   const found=api.profileResults(profiles,index,code);
   assert.equal(found.length,1);
   assert.equal(found[0].name,b.salesman);
   assert.equal('../'+found[0].url,b.avatar);
 }
});
test('new profiles have confirmed phones and retired rows stay out of the public map',()=>{
 const expected={'772':'088 237 2902 / 067 222 450 / 096 719 0999','773':'088 87 87 032','774':'092 90 96 22','775':'010 722 998 / 099 899 233','776':'089 529 392 / 088 557 4567','777':'097 928 5011','778':'077 544 802','779':'098 545 357','780':'088 88 26 655','781':'096 35 32 116 / 088 391 0505'};
 for(const [code,phone] of Object.entries(expected)){
   const b=all.find(x=>x.code===code);
   assert.equal(b.phone,phone);
   for(const n of phone.split(' / '))assert.ok(api.matches(b,n.replaceAll(' ','')));
   assert.equal(b.image,'');
 }
 for(const code of ['318','411','450','453','483','496'])assert.ok(!all.some(b=>b.code===code),code);
 assert.equal(new Set(all.map(b=>b.code)).size,all.length);
 assert.equal(all.length,geo.length);
});
test('nearby heading omits the total without removing ranked nearby markers',()=>{
 const script=fs.readFileSync(path.join(__dirname,'../site/map/app.js'),'utf8');
 assert.match(script,/class="near-title"[^<]*t\.nearby/);
 assert.doesNotMatch(script,/class="near-title"[^<]*nearList\.length/);
});
test('matches exact codes, normalized phone, name and salesperson',()=>{
 const b=all.find(x=>x.code==='755');
 for(const q of ['0755','0976003311','沙当东扎','ផ្សារដងទង់ចាស់-690'])assert.ok(api.matches(b,q),q);
 assert.ok(!api.matches(b,'75'));
});
test('stable backend edits, new branches, media and visibility reach the finder',()=>{
 const id='branch:'+rows.findIndex(x=>x.code==='755');
 const changes={[id]:{name:'Changed',lat:12,lng:104},'new:test':{name:'Added',code:'9999'}};
 const list=api.join(geo,rows,{branchOverrides:changes,overrides:{'static:media/agency-690.webp':{deleted:true}}});
 const b=list.find(x=>x.code==='755');
 assert.equal(b.name_km,'Changed');assert.equal(b.lon,104);assert.equal(b.avatar,'');
 assert.ok(list.some(x=>x.code==='9999'));
 changes[id].deleted=true;
 assert.ok(!api.join(geo,rows,{branchOverrides:changes}).some(x=>x.code==='755'));
});
test('map photos are present, no prohibited contact or delivery fields',()=>{
 for(const b of all){
  assert.ok(!Object.keys(b).some(k=>/tg_url|delivery|dispatch/i.test(k)));
  for(const asset of [b.image,b.avatar].filter(Boolean))assert.ok(fs.existsSync(path.resolve(__dirname,'../site/map',asset)),asset);
 }
});

test('mobile map and list share one search form outside the switchable panes',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../site/map/index.html'),'utf8');
 assert.equal(html.match(/id="searchInput"/g).length,1);
 const shared=html.slice(html.indexOf('<main'),html.indexOf('<aside'));
 assert.match(shared,/<form id="branchSearch"[^>]+role="search">/);
 assert.match(shared,/id="searchInput"[^>]+type="search"/);
 assert.match(shared,/id="btnSearch" type="submit"/);
 assert.match(html,/id="mapSearchStatus"[^>]+role="status"/);
});

test('map follows the shared language without losing the current branch search',async()=>{
 const read=file=>fs.readFileSync(path.join(__dirname,'../site/map',file),'utf8');
 const html=read('index.html');
 assert.match(html,/data-preferences/);
 assert.match(html,/src="\.\.\/preferences\.js/);
 const nodes={};
 for(const [,id] of html.matchAll(/\bid="([^"]+)"/g)){
  nodes[id]=Object.assign(new EventTarget(),{
   classList:{toggle(){},add(){},remove(){}},
   setAttribute(key,value){this[key]=value;},querySelectorAll(){return [];}
  });
 }
 const document=Object.assign(new EventTarget(),{getElementById:id=>nodes[id],querySelector:()=>null});
 const window=new EventTarget(),LodaUI={lang:'zh',t:key=>key};
 const data=all.filter(b=>b.code==='769'||b.code==='770');
 let directoryScript;
 document.createElement=tag=>({tag,remove(){}});
 document.body={append(script){directoryScript=script;}};
 vm.runInNewContext(read('app.js'),{window,LodaUI,document,BranchData:api,catalog:{branches:[]},
  URL,setTimeout(){},clearTimeout(){},sharedGalleryURL:'https://example.org/gallery',fetch:async()=>({ok:true,json:async()=>data})});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(directoryScript.crossOrigin,'anonymous');
 const params=new URL(directoryScript.src).searchParams;
 assert.equal(params.get('mode'),'catalog');
 window.lodaCatalogUpdates({request:params.get('request'),branchOverrides:{}});
 const [branch]=data.filter(b=>b.code==='769');
 assert.equal(nodes.brandTitle.textContent,'LODA 网点查询');
 nodes.searchInput.value='769';
 nodes.searchInput.dispatchEvent(new Event('input'));
 for(const [lang,title] of [['zh','地图'],['en','Map'],['km','ផែនទី']]){
  LodaUI.lang=lang;
  window.dispatchEvent(new Event('loda:preferences'));
  assert.equal(nodes.lblTabMap.textContent,title);
  assert.equal(nodes.resultCount.textContent,'');
  assert.equal(nodes.brandSub.textContent,'');
  assert.ok(!nodes.provinceChips.innerHTML.includes('chip-count'));
  assert.ok(nodes.branchList.innerHTML.includes((lang==='zh'?branch.name_zh:branch.name_km)+'-769'));
  assert.equal(nodes.searchInput.value,'769');
 }
 nodes.searchInput.value='៩៩៩៩៩';
 nodes.searchInput.dispatchEvent(new Event('input'));
 assert.ok(nodes.mapSearchStatus.textContent);
 nodes.searchInput.value='៧៦៩';
 nodes.searchInput.dispatchEvent(new Event('input'));
 assert.equal(nodes.mapSearchStatus.textContent,'');
 assert.ok(nodes.branchList.innerHTML.includes(branch.name_km+'-769'));
 assert.ok(!nodes.branchList.innerHTML.includes('-770'));
 nodes.searchInput.focus=()=>{};
 nodes.btnClearSearch.dispatchEvent(new Event('click'));
 assert.equal(nodes.searchInput.value,'');
 assert.ok(nodes.branchList.innerHTML.includes('-770'));
});

test('profile search matches warehouse codes and supports Khmer digits, name and salesperson',()=>{
 const index=api.profileIndex(rows);
 const items=[{name:'Other-111',url:'other'}, {name:'បាត់ដំបង-03',url:'media/170.webp'}];
 for(const query of ['11','១១','ឃ្លាំងបាត់ដំបងរំចេក','马德望隆基仓','បាត់ដំបង-03']){
   assert.deepEqual(api.profileResults(items,index,query),[items[1]]);
 }
 const updated=api.profileIndex(rows,{'branch:0':{name:'Updated',profile:'media/new.webp'}});
 assert.equal(api.warehouses(updated,items[1]).length,0);
 assert.equal(api.warehouses(updated,{url:'media/new.webp'})[0].name,'Updated');
});

test('numeric profile searches never match salesperson numbers or partial codes',()=>{
 const index=api.profileIndex([{code:'125',profile:'a'},{code:'167',profile:'b'}]);
 const items=[{name:'A-89',url:'a'},{name:'B-125',url:'b'}];
 for(const q of ['125','១២៥'])assert.deepEqual(api.profileResults(items,index,q),[items[0]]);
 for(const q of ['12','89'])assert.deepEqual(api.profileResults(items,index,q),[]);
 assert.deepEqual(api.profileResults(items,index,'B-125'),[items[1]]);
});

test('profiles sort numerically by warehouse code with missing codes last and no catalog mutation',()=>{
 const items=['a','b','c','d'].map(url=>({url}));
 const index=api.profileIndex([{code:'100',profile:'a'},{code:'9',profile:'c'},{code:'',profile:'d'}]);
 const order=mode=>api.sortProfiles(items,index,mode).map(x=>x.url).join('');
 assert.equal(order('asc'),'cabd');
 assert.equal(order('desc'),'acbd');
 assert.equal(order('default'),'abcd');
});
test('branch 777 is searchable by its Chinese and Khmer names in both the map and profile directory',()=>{
 const profiles=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../site/data.js'),'utf8')+';catalog.media').filter(m=>m.category==='Agency Profile');
 const index=api.profileIndex(rows);
 const branch=all.find(b=>b.code==='777');
 assert.equal(branch.name_zh,'空杜斯努仓');
 assert.equal(geo.find(b=>b.code==='777').name_zh,branch.name_zh);
 assert.equal(branch.name_km,'ឃ្លាំងឃុំទួលស្នួល');
 for(const name of [branch.name_zh,branch.name_km]){
  assert.ok(api.matches(branch,name));
  assert.ok(api.profileResults(profiles,index,name).some(m=>'../'+m.url===branch.avatar));
 }
});
test('both updated contact numbers find branch 762 and its current profile',()=>{
 const b=all.find(x=>x.code==='762');
 assert.equal(b.phone,'010 960 080 / 097 788 1222');
 for(const q of ['010960080','0977881222'])assert.ok(api.matches(b,q));
 for(const q of ['010960050','0977481222'])assert.ok(!api.matches(b,q));
 assert.equal(b.avatar,'../media/agency-697.webp');
});
