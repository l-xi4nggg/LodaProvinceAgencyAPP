'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const site=path.resolve(__dirname,'../site');
const read=name=>fs.readFileSync(path.join(site,name),'utf8').trim();
const Guest=require('../site/v2/guest.js'),Catalog=require('../site/v2/catalog.js');
const Transfers=require('../site/v2/transfers.js'),Index=require('../scripts/library-index.cjs');
const C=require('../site/collections.js'),B=require('../site/branch-data.js'),zh=require('../site/content-zh.js');
const PostCopy=require('../site/post-copy.js');
const raw=JSON.parse(read('data.js').slice('const catalog='.length,-1));
const array=name=>JSON.parse(read(name).split(/=\s*(?=\[)/,2)[1].slice(0,-1));
const sets=array('facebook-data.js'),captions=array('captions.js');

test('V2 uses the agency pin for tab and touch icons and keeps the horizontal header logo',()=>{
  const html=read('v2/index.html');
  const base=new URL(html.match(/<base href="([^"]+)"/)[1],'https://example.org/LodaProvinceAgencyAPP/v2/');
  const icons=[...html.matchAll(/<link rel="(icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)]
    .map(([,rel,href])=>[rel,new URL(href,base).pathname]);
  assert.deepEqual(icons,[
    ['icon','/LodaProvinceAgencyAPP/agency-pin-180.png'],
    ['icon','/LodaProvinceAgencyAPP/agency-pin.svg'],
    ['apple-touch-icon','/LodaProvinceAgencyAPP/agency-pin-180.png']
  ]);
  for(const [,url] of icons) assert.ok(fs.existsSync(path.join(site,path.basename(url))));
  assert.match(html,/<button class="wordmark"[^>]*><img[^>]*src="Loda\.png"/);
});

test('The introduction is available manually, never on startup or via a stale welcome link',()=>{
  const source=read('v2/app.js');
  assert.doesNotMatch(source,/shouldWelcome|rememberWelcome|loda\.agency\.v2\.welcome|params\.get\('welcome'\)/);
  assert.doesNotMatch(source.slice(source.indexOf('restoreMedia();header();render();')),/welcome\(\)/);
  assert.match(source,/data-do="welcome"/);
  assert.match(source,/case 'welcome':welcome\(\)/);
  assert.match(source,/params\.get\('guide'\)==='1'\)showLesson/);
});
test('V2 introduction explains optional sign-in and keeps both actions in three languages',()=>{
  const locale=vm.runInNewContext(read('v2/languages.js')+'\nLodaLocale',
    {URL,location:{href:'http://localhost/'},document:{documentElement:{}}});
  assert.match(read('v2/app.js'),/<h2 id="dialogTitle" lang="en">LODA Province Agency App V2<\/h2>/);
  for(const k of ['欢迎使用','欢迎游客','查找素材','欢迎搜索','欢迎下载','欢迎发布','为什么需要登录？','欢迎同步','V2 功能介绍','使用指南','开始使用']){
    assert.match(locale.t(k,null,'km'),/[\u1780-\u17ff]/);
    assert.match(locale.t(k,null,'en'),/[A-Za-z]/);
    assert.match(locale.t(k,null,'zh'),/[\u4e00-\u9fff]/);
  }
  for(const lang of ['km','zh','en'])assert.match(locale.t('欢迎同步',null,lang),/Google/);
});
test('Card dates match the filter day across midnight in Cambodia, in every language',()=>{
  const source=read('v2/app.js');
  const locale=vm.runInNewContext(read('v2/languages.js')+'\nLodaLocale',
    {URL,location:{href:'http://localhost/'},document:{documentElement:{}}});
  const day=source.match(/a\.day=new Date\(Guest\.day\(a\.time\).*?;/)[0];
  const markup=source.match(/<time class="asset-date".*?<\/time>/)[0];
  assert.match(source,/!f\.date\|\|a\.day===f\.date/);
  for(const lang of ['km','zh','en']){
    const t=k=>locale.t(k,null,lang);
    const render=vm.runInNewContext(read('v2/icons.js')+'\n(a)=>{'+day+'return `'+markup+'`}',{Guest,t});
    for(const [utc,expected] of [['16:59:59','2026-12-23'],['17:00:00','2026-12-24']]){
      const html=render({time:Date.parse('2026-12-23T'+utc+'Z')});
      assert.ok(html.includes('datetime="'+expected+'"'));
      assert.ok(html.includes('aria-label="'+t('上线日期')+' '+expected+'"'));
      assert.ok(html.endsWith('</svg>'+expected+'</time>'));
    }
  }
});
function libraryOrder(ui){
  const source=read('v2/app.js');
  return vm.runInNewContext(source.match(/const byDate=.*;/)[0]+'\n'+
    source.slice(source.indexOf('const collator='),source.indexOf('function more()'))+
    '\n({order,resultSections,sectionTitle})',ui);
}
test('Latest and All sort by Cambodia day before image priority, with explicit sorts unchanged',()=>{
  const ui={page:'latest',sort:'new',search:{value:''},db:{}};
  const {order:compare}=libraryOrder(ui);
  const rows=[
    ['V2','video','2026-12-24T11:00:00Z'],
    ['V1','video','2026-12-24T11:00:00Z'],
    ['F1','set','2026-12-24T10:00:00Z'],
    ['P1','poster','2026-12-23T17:01:00Z'],
    ['P2','poster','2026-12-24T11:00:00Z'],
    ['P0','poster','2026-12-23T16:59:00Z']
  ].map(([id,type,iso])=>({id,type,time:Date.parse(iso),age:Guest.day(Date.parse(iso))*-1}));
  const ids=()=>rows.slice().sort(compare).map(x=>x.id);
  for(const page of ['latest','grid']){
    ui.page=page;ui.sort='new';
    assert.deepEqual(ids(),['P2','P1','F1','V2','V1','P0']);
    ui.sort='code';assert.deepEqual(ids(),['F1','P0','P1','P2','V1','V2']);
    ui.sort='old';assert.equal(ids()[0],'P0');
  }
  ui.sort='new';ui.search.value='LODA';assert.equal(ids()[0],'V2');
  ui.search.value='';ui.page='heart';assert.equal(ids()[0],'V2');
  ui.db.edits={'favorite:P0':[9],'favorite:V1':[8]};
  assert.deepEqual(ids().slice(0,2),['P0','V1']);
  ui.sort='code';assert.equal(ids()[0],'F1');ui.sort='new';
  ui.page='latest';ui.search.value='COD';assert.equal(ids()[0],'V2');
});
test('A video-only release leads Latest and All ahead of older artwork, even within the same week',()=>{
  const ui={page:'latest',sort:'new',search:{value:''},kinds:{video:'视频'},t:key=>key};
  const {order,resultSections,sectionTitle}=libraryOrder(ui);
  const media=raw.media.filter(x=>x.code==='AF48'||/^V(15[7-9]|16\d|17\d|18[0-3])$/.test(x.code));
  const today=Guest.day(Date.parse('2026-12-30T09:00:00+07:00'));
  const rows=media.map(x=>{
    const time=Date.parse(x.publishedAt),day=Guest.day(time);
    return {id:x.code,type:x.video?'video':'poster',time,age:today-day,day:new Date(day*86400000).toISOString().slice(0,10)};
  });
  const episodes=Array.from({length:27},(_,i)=>'V'+(157+i));
  ui.page='grid';
  const grid=rows.slice().sort(order);
  assert.deepEqual(grid.map(a=>a.id),[...episodes,'AF48']);
  assert.equal(resultSections(grid).get('all'),grid);
  ui.page='latest';
  for(const elapsed of [0,1]){
    const items=rows.map(a=>({...a,age:a.age+elapsed})).sort(order);
    const blocks=resultSections(items);
    assert.deepEqual(Array.from(blocks.values(),sectionTitle),
      [(elapsed?'2026-12-29':'昨天')+' · 视频','2026-12-28 · 图片']);
    assert.deepEqual(items.map(a=>a.id),[...episodes,'AF48']);
    assert.deepEqual(Array.from(blocks.values().next().value,a=>a.id),episodes);
  }
});
test('Latest keeps same-date artwork and video ranges separate for display and selection',()=>{
  const locale=vm.runInNewContext(read('v2/languages.js')+'\nLodaLocale',
    {URL,location:{href:'http://localhost/'},document:{documentElement:{}}});
  const ui={page:'latest',sort:'new',search:{value:''},kinds:{video:'视频'},
    t:key=>locale.t(key,null,'zh')};
  const {order,resultSections,sectionTitle}=libraryOrder(ui);
  const rows=[['video',0],['set',1],['copy',1],['poster',0],['set',4],['poster',2],['video',1]]
    .map(([type,age],id)=>({id,type,age,time:(6-age)*86400000,day:'2026-12-'+(30-age)})).sort(order);
  const blocks=resultSections(rows);
  assert.deepEqual(Array.from(blocks.values(),list=>Array.from(list,a=>a.id)),[[3],[0],[1],[2,6],[5],[4]]);
  assert.deepEqual(Array.from(blocks.values(),sectionTitle),
    ['今天 · 图片','今天 · 视频','昨天 · 图片','昨天 · 其他素材','2026-12-28 · 图片','2026-12-26 · 图片']);
  for(const key of ['图片','其他素材']){
    assert.match(locale.t(key,null,'km'),/[\u1780-\u17ff]/);
    assert.match(locale.t(key,null,'en'),/[A-Za-z]/);
  }
  ui.sort='old';assert.equal(resultSections(rows).get('all'),rows);
  ui.sort='new';ui.search.value='COD';assert.equal(resultSections(rows).get('all'),rows);
  ui.search.value='';ui.page='grid';assert.equal(resultSections(rows).get('all'),rows);
});
test('Loading more appends across multiple Latest sections without replacing previous cards',()=>{
  const rows=Array.from({length:76},(_,id)=>({id,type:id<39?'poster':'video',age:id<38?0:1,day:id<38?'2026-12-30':'2026-12-29'}));
  const blocks=[];
  const box={
    replaceChildren(){blocks.length=0},
    insertAdjacentHTML(where,html){blocks.push({key:html.match(/data-range="([^"]+)"/)[1],ids:[]})},
    lastElementChild:{insertAdjacentHTML(where,html){blocks.at(-1).ids.push(...JSON.parse('['+html.slice(0,-1)+']'))}}
  };
  const ui={page:'latest',sort:'new',search:{value:''},kinds:{video:'视频'},visible:rows,limit:36,
    $:sel=>sel==='#results'?box:{},multi:false,button:()=>'',icon:()=>'',t:k=>k,card:a=>a.id+','};
  const source=read('v2/app.js');
  const render=vm.runInNewContext(source.match(/const byDate=.*;/)[0]+'\n'+
    source.slice(source.indexOf('const collator='),source.indexOf('let lastFilter;'))+
    '\nsections=resultSections(visible);({results,extend})',ui);
  render.results();
  const first=blocks[0];
  assert.equal(first.ids.length,36);
  render.extend();
  assert.equal(blocks[0],first);
  assert.deepEqual(blocks.map(b=>b.ids.length),[38,1,33]);
  render.extend();
  assert.deepEqual(blocks.flatMap(b=>b.ids),rows.map(a=>a.id));
  assert.equal(new Set(blocks.map(b=>b.key)).size,3);
});
function sessionUI(){
  const source=read('v2/app.js');
  const part=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
  const ui={page:'poster',localized:p=>p==='poster',tab:'all',sort:'old',
    multi:false,selected:new Set(),search:{value:'LODA'},render(){},top(){}};
  vm.runInNewContext([
    part('const filters=','let tab='),'filter=filters();',
    part('function clear(','function navigate('),
    part('function refineSearch(','search.addEventListener(\'input\',refineSearch)')
  ].join('\n'),ui);
  return ui;
}
function facetUI(rows){
  const js=read('v2/app.js'),part=(start,end)=>js.slice(js.indexOf(start),js.indexOf(end,js.indexOf(start)));
  const ui={LibraryCatalog:Catalog,Collections:C,URL,source:()=>rows,get:id=>rows.find(a=>a.id===id),
    location:{href:'https://example.org/'},locale:{lang:'zh'},params:new URLSearchParams(),
    page:rows[0].type,localized:p=>['video','poster'].includes(p),search:{value:''},tab:'all',detail:null,theme:'',sort:'new',
    views:{video:'视频',covers:'Facebook Cover'},sortNames:{},tabNames:{},selected:new Set(),metric(){},render(){}};
  vm.runInNewContext([
    part('const filters=','let tab='),'filter=filters();',
    part('function clear(','function navigate('),part('const groups=','const textFor='),
    part('const posterGroups=','const businessOf='),
    part('function mediaScope(','function artworkBar('),part('function chooseFacet(','const params='),
    part('function restoreMedia(','function syncMedia(')
  ].join('\n'),ui);
  return ui;
}
test('Branch posters open on locations, isolate visits and counter conversations and preserve shared links',()=>{
  const posters=raw.media.filter(x=>x.category==='Content Poster');
  const meta=Object.fromEntries(posters.map(x=>[x.url,{hash:'test'}]));
  const rows=Catalog.build({media:posters,branches:[]},[],[],meta,C,B,zh);
  const ui=facetUI(rows),topic=()=>ui.mediaURL().searchParams.get('type');
  const restore=query=>{
    ui.params=new URLSearchParams('view=posters&'+query);
    ui.restoreMedia();
    return [ui.filter.language,ui.filter.business,ui.filter.topic];
  };
  const network=rows.filter(a=>a.group==='网点海报');
  assert.ok(network.every(a=>a.groups.length===1&&a.subs.length===1));
  assert.ok(!rows.some(a=>a.subs.includes('网点')));
  const labels=['网点介绍','门店联系方式','门店指引','柜台沟通'];
  for(const [lang,counts] of [['km',[86,59,57,8]],['zh',[23,0,21,11]]]){
    const local=network.filter(a=>a.lang===lang);
    assert.deepEqual(labels.map(t=>local.filter(a=>a.sub===t).length),counts);
    assert.equal(local.length,counts.reduce((a,b)=>a+b));
  }
  for(const id of ['AF96','AG06','K29','H43','AK51'])assert.equal(ui.get(id).sub,'网点介绍',id);
  for(let i=0;i<10;i++){
    assert.equal(ui.get('AH'+(88+i)).sub,'门店指引');
    assert.equal(ui.get('AJ'+(10+i)).sub,'柜台沟通');
    const pack=ui.get('AH'+(18+i));
    assert.deepEqual([pack.group,pack.sub],['本土','其它']);
  }
  assert.deepEqual(restore('group=L&type=branches'),['km','网点海报','网点介绍']);
  const facets=ui.mediaFacets(ui.filter);
  assert.deepEqual([...facets.businesses],['本土','网购','快递','政策','网点海报','直播与电商','产品']);
  assert.deepEqual([...facets.topics],labels);
  assert.equal(ui.mediaURL().searchParams.get('group'),'branches');
  ui.chooseFacet('topic','门店联系方式');assert.equal(topic(),'contacts');
  assert.deepEqual(restore('art=km&group=branches&type=contacts'),['km','网点海报','门店联系方式']);
  ui.chooseFacet('topic','门店指引');assert.equal(topic(),'visit');
  ui.chooseFacet('topic','柜台沟通');assert.equal(topic(),'counter');
  ui.chooseFacet('language','zh');assert.equal(topic(),'counter');
  ui.chooseFacet('topic','');assert.equal(topic(),'all');
  assert.deepEqual(restore('art=zh&group=branches&type=all'),['zh','网点海报','']);
  assert.deepEqual(restore('group=L&type=branches&asset=AH93'),['km','网点海报','门店指引']);
  assert.deepEqual(restore('art=zh&group=L&type=branches&asset=AJ10'),['zh','网点海报','柜台沟通']);
  assert.deepEqual(restore('group=L&type=branches&asset=AH23'),['km','本土','其它']);
  assert.deepEqual(restore('group=L&type=other&asset=AK51'),['km','网点海报','网点介绍']);
  assert.deepEqual(restore('group=branches&q=AJ15'),['km','网点海报','']);
  ui.chooseFacet('business','本土');
  assert.deepEqual([...ui.mediaFacets(ui.filter).topics],['套餐','常规报价','COD','其它']);
  ui.chooseFacet('business','网点海报');assert.equal(topic(),'network');
});
test('Videos → Cartoon Videos opens season 2 and accepts old category and episode URLs',()=>{
  const series=Catalog.services['loda-family'];
  const ui=facetUI(['网购第一季','网购第二季','本土'].map((sub,i)=>({
    type:'video',id:['V157','V184','V214'][i],lang:'km',groups:[series],cartoon:true,sub,subs:[sub]
  })));
  const restore=query=>{
    ui.params=new URLSearchParams('view=videos&group=loda-family'+query);
    ui.restoreMedia();
    return ui.filter.topic;
  };
  const type=()=>ui.mediaURL().searchParams.get('type');
  assert.equal(restore(''),'网购第二季');assert.equal(type(),'season2');
  assert.equal(ui.page,'video');
  ui.chooseFacet('topic','网购第一季');assert.equal(type(),'season1');
  assert.equal(restore('&type=season1&art=km'),'网购第一季');
  ui.chooseFacet('topic','本土');assert.equal(type(),'domestic');
  assert.equal(restore('&type=domestic'),'本土');
  ui.chooseFacet('topic','');assert.equal(type(),'all');
  assert.equal(restore('&type=all'),'');
  assert.equal(restore('&asset=V157'),'网购第一季');
  assert.equal(restore('&q=V157'),'');
  ui.chooseFacet('business','');
  assert.equal(type(),null);assert.equal(ui.mediaFacets(ui.filter).topics.length,0);
  ui.chooseFacet('business',series);
  assert.equal(ui.filter.topic,'网购第二季');
  assert.deepEqual([...ui.mediaFacets(ui.filter).topics],['网购第一季','网购第二季','本土']);
  for(const [query,label] of [
    ['view=cartoons','网购第二季'],['view=cartoons&group=all',''],['view=cartoons&group=loda-family&type=all',''],
    ['view=cartoons&group=loda-family&type=season1','网购第一季'],['view=cartoons&type=domestic','本土'],
    ['view=videos&group=L&asset=V214','本土'],['view=videos&group=S&asset=V157','网购第一季']
  ]){
    ui.params=new URLSearchParams(query);
    ui.restoreMedia();
    assert.equal(ui.page,'video');
    assert.equal(ui.filter.business,series);
    assert.equal(ui.filter.topic,label);
    assert.equal(ui.mediaURL().searchParams.get('view'),'videos');
    assert.equal(ui.mediaURL().searchParams.get('group'),'loda-family');
  }
});
test('Changing accounts keeps the public catalog and drops personal filters and selections',()=>{
  const ui=sessionUI();
  Object.assign(ui.filter,{business:'本土',topic:'套餐',state:'done',fav:'yes',posted:'yes',inbox:'recent'});
  ui.multi=true;ui.selected.add('S63');ui.tab='left';
  ui.clear(true);
  assert.deepEqual([ui.filter.language,ui.filter.business,ui.filter.topic,ui.sort],['km','本土','套餐','old']);
  for(const key of ['state','fav','posted','inbox'])assert.equal(ui.filter[key],'');
  assert.equal(ui.multi,false);assert.equal(ui.selected.size,0);assert.equal(ui.tab,'all');
});
test('Search starts across languages and retains explicit library filters when refining a query',()=>{
  const ui=sessionUI();
  ui.filter.business='本土';ui.refineSearch();
  assert.equal(ui.page,'latest');assert.equal(ui.filter.language,'');assert.equal(ui.filter.business,'');
  Object.assign(ui.filter,{type:'poster',business:'本土',language:'km'});
  for(const page of ['latest','grid']){
    ui.page=page;
    for(const value of ['LODA 本土','','S63']){
      ui.search.value=value;ui.refineSearch();
      assert.deepEqual([ui.filter.type,ui.filter.business,ui.filter.language],['poster','本土','km']);
    }
  }
});
function bundle(){
  const meta=JSON.parse(Index.build(site,raw).trim().slice('const libraryFiles='.length,-1));
  return Catalog.build(raw,sets,PostCopy.captions(captions),meta,C,B,zh);
}
test('Remove the LODA homepage from post copy and plain TXT without removing unrelated links',()=>{
  const body='看图搜同款\n\nhttps://example.com/ #购物';
  for(const url of ['www.loda.com.kh','https://www.loda.com.kh/','HTTP://WWW.LODA.COM.KH','https://loda.com.kh']){
    const copy=body+'\n\n'+url;
    for(const type of ['set','poster','video'])assert.equal(PostCopy.forItem({type,copy}),body+'\n\n'+PostCopy.tags);
    assert.equal(PostCopy.forItem({type:'copy',copy}),body);
    assert.equal(PostCopy.captions([{text:copy}])[0].text,body);
  }
  assert.equal(PostCopy.clean('A\n\nwww.loda.com.kh\n\nB'),'A\n\nB');
  const other='info@loda.com.kh https://www.loda.com.kh/help https://www.loda.com.kh.example.org';
  assert.equal(PostCopy.clean(other),other);
});
test('Post captions have one brand footer without rewriting other hashtags, links or text-only assets',()=>{
  const tags='#lodaprovinceagency #lodaexpress';
  const text='មើលទំនិញ #购物\nhttps://example.org/#lodaexpress #lodaexpressVIP';
  assert.equal(PostCopy.withTags('   '),'');
  assert.equal(PostCopy.withTags(text+'\n#LODAExpress #LodaProvinceAgency #lodaexpress'),text+'\n\n'+tags);
  assert.equal(PostCopy.withTags(PostCopy.withTags(text)),text+'\n\n'+tags);
  assert.equal(PostCopy.forItem({type:'copy',copy:text}),text);
  assert.equal(PostCopy.forItem({type:'set',copy:''}),'');
  for(const page of ['../tests/fixtures/library-v1.html','v2/index.html']){
    const html=read(page);
    assert.ok(html.includes('src="post-copy.js'));
    assert.ok(html.indexOf('src="post-copy.js')<html.indexOf(page.startsWith('../')?'src="facebook.js':'src="v2/app.js'));
  }
});
test('Drafts respect the artwork language and avoid borrowing personal or promotional details',()=>{
  const branch={type:'branch',lang:'km',stations:[{name:'ឃ្លាំង',phone:'012345678',sale:'Agent A'}]};
  assert.equal(PostCopy.forItem(branch),'');
  assert.equal(PostCopy.forItem({...branch,copy:'Agent A'}),'');
  const poster={type:'poster',group:'快递',lang:'zh',title:'中国小包运费 $0.17'};
  const small=PostCopy.forItem(poster);
  assert.match(small,/金边.*外省/);assert.doesNotMatch(small,/\$|0\.17/);
  assert.match(PostCopy.forItem({...poster,postTopic:'air'}),/空运/);
  assert.match(PostCopy.forItem({...poster,lang:'km',postTopic:'fragile'}),/ងាយបែក/);
  assert.equal(PostCopy.forItem({...poster,copy:'已经配好的正文'}),'已经配好的正文\n\n'+PostCopy.tags);
});
test('Only V2 serves the library, preserving old bookmarks, shared media and map queries',()=>{
  for(const f of fs.readdirSync(path.join(site,'v2')).filter(f=>f.endsWith('.js')))new vm.Script(read('v2/'+f),{filename:f});
  const route=query=>{
    let target;
    vm.runInNewContext(read('version.js'),{URL,location:{href:'https://example.org/agency/'+query,replace:x=>{target=x}}});
    return target;
  };
  for(const q of ['?version=v1&view=shared','?version=v2&view=shared','?view=shared','?view=admin'])assert.equal(route(q),undefined);
  for(const q of ['?version=v1','?version=v1&view=posters&group=L','?version=unknown','?version=v1&asset=AA15&lang=km#photo'])
    assert.equal(route(q),'https://example.org/agency/v2/'+q.replace(/version=(v1|unknown)/,'version=v2'));
  assert.equal(route('?view=directory&lang=zh#pin'),'https://example.org/agency/map/?lang=zh#pin');
  for(const q of ['','?view=videos&group=L&lang=km','?view=posters&fb=sets&fbLang=zh','?asset=S63#photo'])assert.equal(route(q),'https://example.org/agency/v2/'+q);
  assert.match(read('index.html'),/id="sharedFrame"/);
  assert.doesNotMatch(read('index.html')+read('v2/index.html')+read('v2/app.js'),/version=v1|id="openV2"|src="app\.js"|['"]V1['"]/);
  const q='?version=v2&view=posters&group=L&type=rates&lang=km#photo';
  assert.equal(route(q),'https://example.org/agency/v2/'+q);
});
test('V2 index covers each active file once, preserves Facebook order, excludes collages and retired entries',()=>{
  const rows=bundle(),active=raw.media.filter(Catalog.isPublished);
  const liveSets=sets.filter(Catalog.isPublished),liveCopy=captions.filter(Catalog.isPublished);
  const files=rows.flatMap(a=>a.files);
  assert.equal(rows.length,active.length+liveSets.length+liveCopy.length);
  assert.equal(new Set(rows.map(x=>x.id)).size,rows.length);
  assert.equal(files.length,active.length+liveSets.reduce((n,s)=>n+s.images.length,0)+liveCopy.length);
  const byId=new Map(rows.map(a=>[a.id,a]));
  for(const x of [...raw.media,...sets,...captions].filter(x=>x.suspended||x.images?.length===5)){
    assert.equal(byId.has(x.code||x.id),false,x.code||x.id);
  }
  assert.deepEqual([3,4,5].map(n=>rows.filter(a=>a.type==='set'&&a.files.length===n).length),[572,571,0]);
  const revised=rows.filter(a=>a.id.startsWith('AGRV-'));
  assert.equal(revised.length,45);
  assert.ok(revised.every(a=>a.type==='set'&&a.lang==='km'));
  for(const id of ['AN44','AO45'])assert.equal(byId.get(id).group,'政策',id);
  const agency=sets.filter(s=>s.id.startsWith('AGCY-'));
  assert.equal(agency.length,160);
  assert.deepEqual([3,4].map(n=>agency.filter(s=>s.images.length===n).length),[80,80]);
  for(const s of agency){
    assert.equal(s.suspended,'content-review',s.id);
    assert.equal(byId.has(s.id),false,s.id);
  }
  for(const id of ['A41','A67','B71','T71','T72','AF55','QA-Z18A','NY27-04','CAP11','CAP12'])assert.ok(!byId.has(id),id);
  for(const id of ['F12','BIZ2-C3-01','KM-C3-11','KM-C4-24','H70','AC93'])assert.ok(byId.has(id),id);
  for(const a of rows.filter(a=>a.groups.includes('快递')||a.type==='copy')){
    assert.doesNotMatch([a.title,a.km,a.en,PostCopy.forItem(a)].join(' '),/日本|日韩|ជប៉ុន|Japan|🇯🇵/i,a.id);
  }
  const regional=rows.filter(a=>a.subs.includes('韩越海报'));
  assert.deepEqual(['km','zh'].map(lang=>regional.filter(a=>a.lang===lang).length),[123,118]);
  for(const id of ['AG64','AI56'])assert.ok(regional.some(a=>a.id===id));
  const holiday=rows.filter(a=>a.newYear);
  assert.deepEqual(['km','zh'].map(lang=>holiday.filter(a=>a.lang===lang).length),[38,15]);
  assert.ok(holiday.every(a=>a.type==='poster'&&!a.facebookCover&&a.groups.length));
  assert.match(read('v2/app.js'),/'set','covers','newyear','video','guide'/);
  const clips=rows.filter(a=>a.type==='guide'||a.type==='video');
  const bodies=clips.map(a=>a.copy?.trim());
  assert.ok(bodies.every(Boolean),'supply captions for new clips and tutorials');
  assert.equal(new Set(bodies).size,clips.length,'write an individual post for each clip');
  assert.match(byId.get('V85').copy,/代理 App/);
  assert.match(byId.get('V110').title,/磨毛器/);
  assert.match(byId.get('V110').copy,/ជម្រុះរោម/);
  for(const n of [140,144,145,148,150])assert.match(byId.get('V'+n).copy,/ឆ្មា|🐱/u);
  for(const n of [152,153,154,155,156])assert.match(byId.get('V'+n).copy,/ដំណើររបស់កញ្ចប់មួយ/);
  const series=Catalog.services['loda-family'];
  assert.equal(series,'卡通视频');
  const family=rows.filter(a=>a.groups.includes(series));
  assert.equal(family.length,91);
  assert.ok(family.every(a=>a.cartoon&&a.groups.length===1));
  const season=family.filter(a=>a.en.startsWith('LODA Family S01'));
  const second=family.filter(a=>a.en.startsWith('LODA Family S02'));
  assert.equal(second.length,30);
  for(const [i,a] of second.entries()){
    const ep=String(i+1).padStart(2,'0');
    assert.equal(a.id,'V'+(184+i));
    assert.deepEqual(a.subs,['网购第二季']);
    assert.equal(a.lang,'km');
    assert.deepEqual(a.groups,[series]);
    assert.ok(a.title.includes('LODA 一家人 第二季 第'+ep+'集'));
    assert.ok(a.km.includes('រដូវកាលទី ២ ភាគ '+ep));
    assert.ok(a.files[0].name.startsWith(a.id+'_LODA_Family_S02E'+ep+'_'));
    assert.ok(a.copy.includes('ភាគ '+ep)&&a.duration>30);
  }
  for(let n=214;n<=265;n++){
    const a=byId.get('V'+n);
    assert.equal(a.type,'video');
    assert.deepEqual(a.groups,[n<248?series:'产品']);
    if(n<248)assert.deepEqual(a.subs,['本土']);
    assert.ok(a.duration>0&&a.lang==='km');
    if(n<248)assert.ok(a.title.includes('本土快递 第'+String(n-213).padStart(2,'0')+'集'));
  }
  assert.deepEqual(season.map(a=>a.id),Array.from({length:27},(_,i)=>'V'+(157+i)));
  assert.equal(rows.filter(a=>a.type==='video').length,223);
  assert.equal(rows.filter(a=>a.type==='video'&&a.groups.includes('网购')).length,5);
  assert.equal(rows.filter(a=>a.type==='video'&&a.groups.includes('本土')).length,22);
  assert.equal(season.length,27);
  for(const [i,a] of season.entries()){
    const ep=String(i+1).padStart(2,'0');
    assert.equal(a.id,'V'+(157+i));
    assert.deepEqual(a.subs,['网购第一季']);
    assert.equal(a.type,'video');
    assert.equal(a.lang,'km');
    assert.deepEqual(a.groups,[series]);
    assert.ok(a.title.includes('LODA 一家人 第一季 第'+ep+'集'));
    assert.ok(a.km.includes('គ្រួសារ LODA')&&a.km.includes('ភាគ '+ep));
    assert.ok(a.en.startsWith('LODA Family S01E'+ep+' '));
    assert.ok(a.files[0].name.startsWith(a.id+'_LODA_Family_S01E'+ep+'_'));
    assert.ok(a.copy.includes('ភាគ '+ep)&&a.duration>30);
  }
  const future=PostCopy.forItem({type:'video',lang:'zh',group:'产品',title:'包裹在路上'});
  assert.match(future,/包裹在路上/);
  assert.doesNotMatch(future,/同款|保存图片/);
  for(const x of active.filter(x=>x.copy))assert.equal(byId.get(x.libraryId||x.code).copy,x.copy);
  for(const a of rows){
    const post=PostCopy.forItem(a);
    assert.doesNotMatch(post,/www\.loda\.com\.kh\b/i,a.id);
    if(a.type==='copy'){assert.equal(post,a.files[0].text);continue}
    if(a.type==='branch'){assert.equal(post,'',a.id);continue}
    assert.ok(post.endsWith('\n\n'+PostCopy.tags),a.id);
    assert.equal(PostCopy.withTags(post),post,a.id);
    assert.doesNotMatch(post,/undefined|\[object Object\]/,a.id);
    if(a.lang==='km')assert.match(post,/[\u1780-\u17ff]/,a.id);
    if(a.lang==='zh')assert.match(post,/[\u4e00-\u9fff]/,a.id);
    if(a.copy)assert.equal(post,PostCopy.withTags(a.copy),a.id);
  }
  for(const s of liveSets){
    const a=byId.get(s.id);
    assert.deepEqual(a.files.map(x=>x.src.split('?')[0]),s.images.map(x=>x.url));
    assert.equal(a.copy,s.copy);
  }
  for(const c of PostCopy.captions(liveCopy))assert.equal(byId.get(c.code).files[0].hash,Index.hash(c.text));
  for(const a of rows){
    assert.ok(a.title&&a.km&&a.en&&a.group&&a.time,a.id);
    if(['guide','video'].includes(a.type))assert.ok(a.duration>0,a.id);
    for(const f of a.files){
      assert.ok(f.key&&f.name&&f.bytes>0&&/^[a-f0-9]{32}$/.test(f.hash),a.id);
      if(a.type==='branch')assert.equal(f.ext,'PNG');
      if(f.src)assert.ok(f.w>0&&f.h>0&&fs.existsSync(path.join(site,f.src.split('?')[0])),a.id);
    }
  }
  assert.equal(byId.get('V85').type,'guide');
  const covers=C.select(active,'Facebook Cover','all','');
  assert.deepEqual(rows.filter(a=>a.facebookCover).map(a=>a.id),covers.map(a=>a.code));
  const app=read('v2/app.js'),ui={assets:rows,words:[],exactPoster:null};
  const part=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end,app.indexOf(start)));
  vm.runInNewContext([part('const kindOf=','const shortKinds='),part('function source(','const groups='),
    part('function matches(','function inTab(')].join('\n'),ui);
  for(const [page,expected] of [['covers',37],['video',223],['poster',3744]]){
    ui.page=page;
    const shown=ui.source();
    assert.equal(shown.length,expected,page);
    assert.deepEqual(shown,rows.filter(a=>ui.matches(a,{type:page})));
    assert.ok(shown.every(a=>!!a.facebookCover===(page==='covers')));
  }
  ui.page='video';
  const videos=ui.source(),tabs=facetUI(videos);
  assert.deepEqual([...tabs.mediaFacets(tabs.filter).businesses],['本土','网购','卡通视频','产品']);
  assert.equal(new Set(videos.map(a=>a.id)).size,223);
  assert.deepEqual(videos.filter(a=>ui.matches(a,{business:series})),family);
  tabs.chooseFacet('business',series);
  assert.equal(videos.filter(a=>ui.matches(a,tabs.filter)).length,30);
  tabs.chooseFacet('topic','本土');
  assert.equal(videos.filter(a=>ui.matches(a,tabs.filter)).length,34);
  tabs.chooseFacet('business','本土');
  assert.equal(tabs.filter.topic,'');
  assert.equal(videos.filter(a=>ui.matches(a,tabs.filter)).length,22);
  ui.page='grid';assert.equal(ui.source().length,rows.length);
  const oldCover=facetUI(rows);
  oldCover.params=new URLSearchParams('view=posters&group=policy&asset=AM54');
  oldCover.restoreMedia();
  assert.equal(oldCover.page,'covers');
  for(const [code,service,topic] of [['AF43','本土','套餐'],['AF44','政策','新客优惠'],['AF45','政策','新客优惠'],['AF46','本土','COD'],['AF47','本土','COD']]){
    const cover=byId.get(code);
    assert.equal(cover.facebookCover,true);
    assert.equal(cover.type,'poster');
    assert.ok(cover.groups.includes(service)&&cover.subs.includes(topic));
    assert.equal(cover.files.length,1);
    assert.equal(cover.files[0].name,covers.find(item=>item.code===code).file);
  }
  for(const group of C.sections('Content Poster').filter(k=>!['all','zh'].includes(k))){
    const v1=C.select(active,'Content Poster',group,'').map(x=>x.code).sort();
    // In V2, branch posters and the rest of the domestic posters partition the old L service.
    const v2=rows.filter(a=>a.type==='poster'&&a.lang!=='zh'&&
      (a.groups.includes(Catalog.services[group])||group==='L'&&a.group===Catalog.services.branches)).map(x=>x.code).sort();
    assert.equal(v1.length,v2.length,group);
    assert.ok(v1.every((v,i)=>v===v2[i]),group);
  }
});
test('A first visit covers seven Cambodian calendar days. Reload and revisit never clear the inbox',()=>{
  const db=Guest.initial(),now=Date.parse('2026-12-23T17:01:00Z');
  Guest.visit(db,now);
  assert.equal(new Date(db.baseline).toISOString(),'2026-12-17T17:00:00.000Z');
  assert.equal(Guest.arrivalStart(db,now,[]),db.baseline);
  db.seen.a='1';Guest.visit(db,now+100,true);assert.equal(db.since,db.baseline);
  Guest.visit(db,now+86400000);assert.equal(db.since,now+100);
  assert.equal(db.seen.a,'1');assert.deepEqual(db.downloads,{});
});
test('Returning during the day counts every batch since Cambodia midnight in both the banner and its filters',()=>{
  const midnight=Date.parse('2026-12-24T17:00:00Z'),hour=3600000;
  const db=Guest.initial(),now=midnight+15*hour;
  Guest.visit(db,midnight+12*hour);
  Guest.visit(db,now);
  const assets=[-1,0,11*hour,14*hour,15*hour+1].map((offset,i)=>({id:i,time:midnight+offset,type:i===3?'set':'poster'}));
  const ui={Guest,assets,db,now,today:Guest.day(now),words:[],exactPoster:null};
  const app=read('v2/app.js');
  const run=vm.runInNewContext('let recent,recentFrom;\n'+
    app.slice(app.indexOf('const kindOf='),app.indexOf('const shortKinds='))+
    app.slice(app.indexOf('const recentLabel='),app.indexOf('function metric('))+
    app.slice(app.indexOf('function matches('),app.indexOf('function inTab('))+
    '()=>{refreshArrivals();return {label:recentLabel(),recent,filtered:assets.filter(a=>matches(a,{inbox:"recent"})),posters:assets.filter(a=>matches(a,{inbox:"recent",type:"poster"}))}}',ui);
  for(const reload of [false,true]){
    if(reload)Guest.visit(db,now+1,true);
    const {label,recent,filtered,posters}=run();
    assert.equal(label,'今天');
    assert.deepEqual(recent,assets.slice(1,4));
    assert.deepEqual(filtered,recent);
    assert.deepEqual(posters,assets.slice(1,3));
    assert.equal(db.since,midnight+12*hour);
  }
});
test('A new Cambodia day only carries over a previous release day if a later batch was missed',()=>{
  const db=Guest.initial(),midnight=Date.parse('2026-12-25T17:00:00Z');
  Guest.visit(db,midnight-60000);
  Guest.visit(db,midnight+1000,true);
  const assets=[{time:midnight-90000},{time:midnight}];
  assert.equal(Guest.arrivalStart(db,midnight+1000,assets),midnight);
  assets.push({time:midnight-1000});
  assert.equal(Guest.arrivalStart(db,midnight+1000,assets),midnight-86400000);
});
test('Partial downloads survive sorting and retitling. Changed files only need downloading once',()=>{
  const db=Guest.initial(),a={id:'x',lang:'km',type:'set',files:['a','b','c','d'].map(key=>({key,hash:key}))};
  Guest.record(db,[0,1,2].map(index=>({index,a})));
  assert.equal(db.downloads[Guest.fileKey(a,0)].confirmed,false);
  assert.equal(Guest.saved(db,{...a,lang:'zh'},0),false);
  a.files.reverse();a.title='Edited';a.group='Moved';
  const missing=()=>a.files.filter((f,i)=>!Guest.saved(db,a,i)).map(f=>f.key);
  assert.deepEqual(missing(),['d']);assert.equal(Guest.updated(db,a),false);
  a.files[1].hash='changed';
  assert.equal(Guest.updated(db,a),true);assert.deepEqual(missing(),['d','c']);
  Guest.record(db,[{index:1,a}],true);
  assert.equal(Guest.updated(db,a),false);assert.deepEqual(missing(),['d']);
  Guest.undo(db,a,1);assert.equal(Guest.updated(db,a),true);
});
test('Only approved same-type language pairs can switch or resume',()=>{
  const a={type:'video',duration:20,lang:'km'},b={...a,lang:'zh'},p={type:'poster',lang:'zh'};
  const table=new Map([['k',a],['z',b],['p',p]]);
  Catalog.linkEditions(table,[['k','p']]);assert.equal(a.family,undefined);
  Catalog.linkEditions(table,[['k','z']]);assert.equal(b.family,'k');assert.equal(b.timeline,undefined);
  delete a.family;delete b.family;
  Catalog.linkEditions(table,[['k','z',true]]);assert.equal(b.timeline,'k');
});
test('V2 requests separate files in order. Invalid and cancelled files are never recorded',async()=>{
  assert.doesNotMatch(read('v2/index.html'),/batch-zip/);
  assert.doesNotMatch(read('v2/transfers.js'),/LodaZip|showSaveFilePicker|\.zip/i);
  const controller=new AbortController();
  await assert.rejects(Transfers.one({text:'test',bytes:8},controller.signal),/Incomplete/);
  controller.abort();
  await assert.rejects(Transfers.one({text:'test',bytes:4},controller.signal),{name:'AbortError'});
  assert.equal(Catalog.normalize('  S ០១ '),'s01');
  const {transfer,clicked}=transferBrowser();
  const list=['set','set','poster','video','copy'].map((type,i)=>sample(type,i));
  const history=[],progress=[];
  const record=(items,confirmed)=>{assert.equal(confirmed,false);history.push(...items)};
  await transfer.run(list,new AbortController().signal,record,n=>progress.push(n));
  assert.deepEqual(clicked.map(x=>x.name),list.map(x=>x.name));
  assert.deepEqual(history,list);
  assert.deepEqual(progress,[1,2,3,4,5]);
  const interrupted=new AbortController();
  await assert.rejects(transfer.run(list,interrupted.signal,items=>{
    record(items,false);interrupted.abort();
  },()=>{}),{name:'AbortError'});
  assert.equal(history.length,list.length+1);
  assert.equal(clicked.length,history.length);
  await assert.rejects(transfer.run([{...list[0],bytes:12}],new AbortController().signal,record,()=>{}),/Incomplete/);
  assert.equal(clicked.length,history.length);
});
function sample(type,index){
  const ext={poster:'jpg',set:'jpg',copy:'txt',video:'mp4',branch:'webp'}[type];
  const name='test-'+index+'.'+ext;
  return {a:{type},name,bytes:4,...(type==='copy'?{text:'test'}:{src:name})};
}
function transferBrowser(){
  const clicked=[],canvases=[],navigator={maxTouchPoints:1,share(){},canShare:()=>true};
  const document={body:{append(){}},createElement(tag){
    if(tag==='a')return {click(){clicked.push({name:this.download,blob:this.href})},remove(){}};
    assert.equal(tag,'canvas');
    const canvas={getContext(){return {drawImage(){}}},toBlob(done,type){
      canvases.push([this.width,this.height,type]);
      done(new Blob(['converted'],{type}));
    }};
    return canvas;
  }};
  class Image{async decode(){this.naturalWidth=2048;this.naturalHeight=2048}}
  const transfer=vm.runInNewContext(read('v2/transfers.js')+'\nTransfers',{
    navigator,document,Image,Blob,File:require('node:buffer').File,
    URL:{createObjectURL:b=>b,revokeObjectURL(){}},setTimeout:fn=>fn(),
    fetch:async src=>({ok:true,headers:new Headers(),blob:async()=>src.endsWith('.png')?
      new Blob([Uint8Array.of(137,80,78,71,13,10,26,10)],{type:'image/png'}):new Blob(['test'],{type:'image/jpeg'})})
  });
  return {transfer,clicked,canvases,navigator};
}
test('Single, batch and photo exports use PNG only for profiles and preserve the original size',async()=>{
  const {transfer,clicked,canvases}=transferBrowser(),signal=new AbortController().signal;
  const branch=sample('branch',1),jpg={...branch,name:'សាខា-2.jpg',src:'b.jpg'};
  const png={...branch,name:'c.png',src:'c.png',bytes:8},poster=sample('poster',4);
  await transfer.one(branch,signal);
  await transfer.run([jpg,png,poster],signal,()=>{},()=>{});
  assert.deepEqual(canvases,[[2048,2048,'image/png'],[2048,2048,'image/png']]);
  assert.deepEqual(clicked.map(x=>[x.name,x.blob.type,x.blob.size]),[
    ['test-1.png','image/png',9],['សាខា-2.png','image/png',9],['c.png','image/png',8],['test-4.jpg','image/jpeg',4]]);
  const list=[branch,jpg,png,poster];
  const recorded=[];
  await transfer.run(list,signal,items=>recorded.push(...items),()=>{},async files=>{
    assert.deepEqual(Array.from(files,f=>f.name),clicked.map(x=>x.name));
    assert.ok(files.every(f=>f.type===clicked[files.indexOf(f)].blob.type));
    return true;
  });
  assert.deepEqual(recorded,list);assert.equal(clicked.length,4);
});
test('Touch photo handoff is bounded, supports fallback, and never logs a cancelled share',async()=>{
  const {transfer,clicked,navigator}=transferBrowser();
  const list=Array.from({length:23},(_,i)=>sample('poster',i));
  assert.ok(transfer.supportsAlbum(list));
  assert.ok(!transfer.supportsAlbum([sample('video',0)]));
  const sizes=[],records=[],record=items=>records.push(...items),noop=()=>{};
  const signal=new AbortController().signal;
  await transfer.run(list,signal,record,noop,async files=>{sizes.push(files.length);return true});
  assert.deepEqual(sizes,[10,10,3]);
  assert.deepEqual(records,list);assert.equal(clicked.length,0);
  const cancel=new AbortController();
  await assert.rejects(transfer.run(list,cancel.signal,record,noop,async()=>{cancel.abort();return true}),{name:'AbortError'});
  assert.deepEqual(records,list);
  await transfer.run(list.slice(0,2),signal,record,noop,async()=>false);
  assert.equal(clicked.length,2);
  navigator.canShare=()=>false;
  await transfer.run(list.slice(2,4),signal,record,noop,()=>assert.fail('Unsupported files'));
  assert.deepEqual(clicked.map(x=>x.name),list.slice(0,4).map(x=>x.name));
  navigator.maxTouchPoints=0;
  assert.ok(!transfer.supportsAlbum(list));
});
