const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const site=file=>fs.readFileSync(path.join(__dirname,'../site',file),'utf8');
const legacyHTML=site('../tests/fixtures/library-v1.html');

function selectTab(nodes,label){
 nodes.filters.children.find(tab=>tab.textContent===label).onclick();
}

// Exercise the public library, independently of the Apps Script gallery.
function library(view='captions',media=[],IntersectionObserver,state=null){
 const nodes={},clipboard=[];
 function element(tag){
  return {tag,value:'',children:[],dataset:{},style:{},classList:{toggle(){},add(){}},isConnected:true,
   setAttribute(key,value){this[key]=value;},focus(){},showModal(){this.open=true;},close(){this.open=false;},
   remove(){this.isConnected=false;},append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;}};
 }
 for(const [,tag,id] of legacyHTML.matchAll(/<(\w+)\b[^>]*\bid="([^"]+)"/g))nodes[id]=element(tag);
 for(const id of ['profileSort','posterSort','mediaSort'])Object.defineProperty(nodes[id],'options',{get(){return this.children;}});
 const window={IntersectionObserver,LodaUI:{lang:'en',t:key=>window.LodaUI.labels?.[key]||key},addEventListener(event,fn){this[event]=fn;},
  getSelection:()=>({selectAllChildren:node=>{window.selected=node.textContent;}})};
 const location=new URL('https://example.org/');
 if(view!==null)location.search=view.startsWith('?')?view:'?view='+view;
 const context=vm.createContext({window,URL,URLSearchParams,location,
  history:{state,replaceState(next,title,url){this.state=next;context.location.href=url.href;}},document:{createElement:element,getElementById:id=>nodes[id]},
  catalog:{media,branches:[]},sharedGalleryURL:'',BranchData:require('../site/branch-data.js'),
  Collections:require('../site/collections.js'),PostCopy:require('../site/post-copy.js'),setTimeout(){},clearTimeout(){},
  navigator:{clipboard:{writeText:async text=>clipboard.push(text)}}});
 const items=vm.runInContext(site('captions.js')+';captionLibrary',context);
 vm.runInContext(site('app.js'),context);
 return {nodes,context,items,clipboard,buttons:i=>nodes.results.children[i].children.at(-1).children};
}
test('video and guide readers copy the post in the clip language without replacing the player',async()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 for(const [code,view,lang] of [['V140','videos&group=P','km'],['V85','tutorials','zh']]){
  const movie=media.find(x=>x.code===code);
  const {nodes,context,buttons,clipboard}=library(view,[movie]);
  const player=nodes.results.children[0].children[0];
  const [download,share,viewText]=buttons(0);
  assert.equal(download.download,movie.file);
  assert.equal(viewText.textContent,'View caption');
  viewText.onclick();
  assert.equal(nodes.captionBody.lang,lang);
  const text=movie.copy+'\n\n#lodaprovinceagency #lodaexpress';
  assert.equal(nodes.captionBody.textContent,text);
  await nodes.captionCopy.onclick();
  assert.equal(clipboard.pop(),text);
  nodes.captionClose.onclick();
  assert.equal(nodes.results.children[0].children[0],player);
  let shared;
  context.navigator.share=payload=>{shared=payload;};
  await share.onclick();
  assert.equal(shared.text,text);
  assert.equal(shared.url,'https://example.org/'+movie.url);
 }
});
test('the homepage starts on the newest posters across categories and puts agency profiles last',()=>{
 const media=[
  {name:'Branch',category:'Agency Profile',url:'branch.jpg'},
  {publishedAt:'2026-12-22',name:'Chinese',category:'Content Poster',url:'zh.jpg',artworkLang:'zh'},
  {publishedAt:'2026-12-23',name:'Khmer',category:'Content Poster',url:'km.jpg',artworkLang:'km',group:'L',localType:'packages'},
  {publishedAt:'2026-12-21',name:'COD',category:'Content Poster',url:'cod.jpg',artworkLang:'km',group:'L',localType:'cod'}
 ];
 for(const link of [null,'','posters','?lang=zh&theme=dark','?lang=en']){
  const {nodes,context}=library(link,media);
  assert.deepEqual(nodes.filters.children.map(b=>b.textContent),[
   'Content Poster','Facebook Cover','Video','Video ការប្រើប្រាស់ APP LODA','Caption','Agency Profile'
  ]);
  assert.equal(nodes.filters.children[0]['aria-pressed'],'true');
  assert.equal(nodes.posterSort.hidden,false);
  assert.equal(nodes.topics.children.find(b=>b.dataset.group==='all')['aria-pressed'],'true');
  assert.equal(nodes.posterSort.value,'newest');
  assert.deepEqual(nodes.results.children.map(c=>c.children[1].textContent),['Khmer','Chinese','COD']);
  assert.equal(nodes.results.children[0].children.some(c=>c.className==='warehouse-info'),false);
  selectTab(nodes,'Agency Profile');
  assert.equal(context.location.searchParams.get('view'),'profiles');
  const reload=library(context.location.search,media);
  assert.equal(reload.nodes.filters.children.at(-1)['aria-pressed'],'true');
  assert.equal(reload.nodes.profileSort.hidden,false);
  assert.equal(reload.nodes.results.children.length,1);
  assert.equal(reload.nodes.results.children[0].children[2].className,'warehouse-info');
  selectTab(reload.nodes,'Content Poster');
  assert.equal(reload.context.location.searchParams.get('view'),'posters');
  assert.equal(reload.nodes.posterSort.hidden,false);
  assert.equal(reload.nodes.posterSort.value,'newest');
  assert.deepEqual(reload.nodes.results.children.map(c=>c.children[1].textContent),['Khmer','Chinese','COD']);
 }
});
test('search from the default view spans all posters until a visitor pins a filter',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library(null,media);
 const search=text=>{nodes.query.value=text;nodes.query.oninput();};
 const chosen=()=>nodes.topics.children.find(b=>b['aria-pressed']==='true').dataset.group;
 for(const text of ['G40','中柬小包裹','Small parcels from China']){
  search(text);
  assert.equal(chosen(),'all');
  assert.equal(nodes.localTypes.hidden,true);
  assert.ok(nodes.results.children.some(c=>c.children[1].textContent.startsWith('G40 ')));
 }
 nodes.posterSort.value='az';nodes.posterSort.onchange();
 search('');
 assert.equal(chosen(),'all');
 assert.equal(nodes.localTypes.hidden,true);
 assert.equal(nodes.status.textContent,'3983 results');
 assert.equal(library(context.location.search,media).nodes.status.textContent,'3983 results');
 nodes.topics.children.find(b=>b.dataset.group==='L').onclick();
 search('G40');
 assert.equal(chosen(),'L');
 assert.equal(nodes.results.children.length,0);
 const linked=library('posters&group=L',media).nodes;
 linked.query.value='G40';linked.query.oninput();
 assert.equal(linked.results.children.length,0);
});
test('returning from a direct shared link opens posters and keeps them on reload',()=>{
 const {nodes,context}=library('shared&lang=zh');
 assert.equal(nodes.mediaLayout.hidden,true);
 nodes.library.onclick();
 assert.equal(nodes.mediaLayout.hidden,false);
 assert.equal(context.location.searchParams.get('view'),'posters');
 assert.equal(context.location.searchParams.get('group'),'all');
 assert.equal(context.location.searchParams.get('type'),null);
 assert.equal(context.location.searchParams.get('lang'),'zh');
 const reload=library(context.location.search);
 assert.equal(reload.nodes.mediaLayout.hidden,false);
 assert.equal(reload.nodes.posterSort.hidden,false);
});
test('old profile sort links and explicit profile links still open the warehouse list',()=>{
 for(const link of ['?sort=asc','?lang=km&sort=newest','profile&sort=desc','profiles&sort=name']){
  const {nodes,context}=library(link);
  assert.equal(nodes.profileSort.hidden,false);
  assert.equal(nodes.profileSort.value,context.location.searchParams.get('sort'));
 }
 assert.equal(library('posters&sort=newest').nodes.posterSort.value,'newest');
});
// With sort=km the Chinese express results retain their catalog order.
function chineseExpressPosters(media){
 return media.filter(m=>!m.deleted&&m.category==='Content Poster'&&m.group==='E'&&
   m.artworkLang==='zh'&&!['air','jkv','live'].includes(m.posterType));
}
test('poster preview loads the original on demand and keeps the separate download and scroll context',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const [first]=chineseExpressPosters(media);
 const {nodes,context}=library('posters&group=E&type=zh&lang=km&sort=km',media);
 const tile=nodes.results.children[0],trigger=tile.children[0],download=tile.children.at(-1).children[0];
 assert.equal(trigger.tag,'button');
 assert.equal(trigger['aria-haspopup'],'dialog');
 assert.equal(trigger.children[0].src,first.thumbnail);
 assert.equal(nodes.imagePane.children.length,0);
 trigger.onclick();
 const image=nodes.imagePane.children.at(-1);
 assert.equal(nodes.imageViewer.open,true);
 assert.equal(image.src,first.url);
 assert.equal(nodes.imageDownload.href,image.src);
 assert.equal(nodes.imageDownload.download,download.download);
 assert.equal(nodes.imageZoom.disabled,true);
 image.onload();
 assert.equal(nodes.imageZoom.disabled,false);
 assert.equal(nodes.imageStatus.hidden,true);
 Object.assign(image,{clientWidth:320,clientHeight:400});
 Object.assign(nodes.imagePane,{clientWidth:320,clientHeight:400});
 image.onclick({target:image,offsetX:200,offsetY:250});
 assert.equal(image.style.width,'640px');
 assert.equal(nodes.imagePane.scrollLeft,240);
 assert.equal(nodes.imagePane.scrollTop,300);
 assert.equal(nodes.zoomLabel.textContent,'Fit to screen');
 nodes.imageZoom.onclick({target:nodes.imageZoom});
 assert.equal(image.style.width,'');
 assert.equal(nodes.zoomLabel.textContent,'Zoom in');
 nodes.imageClose.onclick();nodes.imageViewer.onclose();
 assert.equal(nodes.imageViewer.open,false);
 assert.equal(image.isConnected,false);
 assert.equal(nodes.results.children[0],tile);
 assert.equal(context.location.searchParams.get('type'),'express');
});
test('preview retries failed loads and does not show a stale image after switching posters',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const [,second]=chineseExpressPosters(media);
 const {nodes,context}=library('posters&group=E&type=zh&sort=km',media);
 for(const [lang,label] of [['km','ពង្រីក'],['zh','放大'],['en','Zoom in']]){
  context.window.LodaUI.lang=lang;context.window['loda:preferences']();
  nodes.results.children[0].children[0].onclick();
  assert.equal(nodes.zoomLabel.textContent,label);
  const old=nodes.imagePane.children.at(-1);
  old.onerror();
  assert.equal(nodes.imageRetry.hidden,false);
  nodes.imageRetry.onclick();
  assert.equal(nodes.imageRetry.hidden,true);
  const retry=nodes.imagePane.children.at(-1);
  assert.notEqual(retry,old);
  retry.onload();
  nodes.imageViewer.onclick({target:nodes.imageViewer});
  assert.equal(nodes.imageViewer.open,false);
  nodes.results.children[1].children[0].onclick();
  old.onerror();
  assert.equal(nodes.imageRetry.hidden,true);
  assert.equal(nodes.imageZoom.disabled,true);
  assert.equal(nodes.imageDownload.href,second.url);
  nodes.imageClose.onclick();nodes.imageViewer.onclose();
 }
});
test('viewer follows all filtered results across page boundaries and updates the original download',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&group=E&type=zh&sort=km',media);
 const rows=chineseExpressPosters(media);
 const total=rows.length;
 assert.equal(nodes.results.children.length,24);
 nodes.results.children[23].children[0].onclick();
 const original=nodes.imagePane.children.at(-1);
 assert.equal(nodes.imagePosition.textContent,'24 / '+total);
 nodes.imageNext.onclick();
 assert.equal(nodes.imagePosition.textContent,'25 / '+total);
 assert.equal(nodes.imagePane.children.at(-1).src,rows[24].url);
 assert.equal(nodes.imageDownload.href,rows[24].url);
 assert.equal(nodes.imageDownload.download,rows[24].file);
 assert.equal(nodes.imageTitle.textContent,context.Collections.title(rows[24],'en'));
 original.onerror();
 assert.equal(nodes.imageRetry.hidden,true);
 assert.equal(nodes.results.children.length,24);
 const key=(key,altKey=false)=>nodes.imageViewer.onkeydown({key,altKey,preventDefault(){}});
 key('ArrowLeft');key('ArrowRight',true);
 assert.equal(nodes.imagePosition.textContent,'24 / '+total);
 for(let i=24;i<=total;i++)key('ArrowRight');
 assert.equal(nodes.imagePosition.textContent,total+' / '+total);
 assert.equal(nodes.imageNext.disabled,true);
 assert.equal(nodes.imageDownload.href,rows.at(-1).url);
 nodes.imagePrev.onclick();
 assert.equal(nodes.imagePosition.textContent,(total-1)+' / '+total);
 assert.equal(nodes.imageNext.disabled,false);
 for(const [lang,prev,next] of [['km','រូបភាពមុន','រូបភាពបន្ទាប់'],['zh','上一张','下一张'],['en','Previous image','Next image']]){
  context.window.LodaUI.lang=lang;context.window['loda:preferences']();
  assert.equal(nodes.imagePrev['aria-label'],prev);
  assert.equal(nodes.imageNext['aria-label'],next);
  assert.equal(nodes.imagePosition.textContent,(total-1)+' / '+total);
 }
});
test('horizontal swipes change images but taps, vertical gestures, pinch, cancellation and zoomed pans do not',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes}=library('posters&group=E&type=zh&sort=km',media);
 const total=nodes['local-express-count'].textContent;
 nodes.results.children[0].children[0].onclick();
 const pane=nodes.imagePane,start={clientX:180,clientY:210};
 function swipe(dx,dy=0,mode=''){
  pane.ontouchstart({touches:[start]});
  if(mode==='pinch')pane.ontouchstart({touches:[start,start]});
  if(mode==='cancel')pane.ontouchcancel();
  let prevented=false;
  pane.ontouchend({touches:[],changedTouches:[{clientX:start.clientX+dx,clientY:start.clientY+dy}],
    cancelable:true,preventDefault(){prevented=true;}});
  return prevented;
 }
 assert.equal(nodes.imagePrev.disabled,true);
 swipe(90);
 assert.equal(nodes.imagePosition.textContent,'1 / '+total);
 assert.equal(swipe(-105,7),true);
 assert.equal(nodes.imageDownload.href,chineseExpressPosters(media)[1].url);
 assert.equal(swipe(-17,2),false);
 assert.equal(swipe(-60,100),false);
 assert.equal(swipe(-110,4,'pinch'),false);
 assert.equal(swipe(-110,4,'cancel'),false);
 assert.equal(nodes.imagePosition.textContent,'2 / '+total);
 const image=pane.children.at(-1);
 image.onload();
 Object.assign(image,{clientWidth:390,clientHeight:694});
 Object.assign(pane,{clientWidth:390,clientHeight:720});
 nodes.imageZoom.onclick({target:nodes.imageZoom});
 assert.equal(swipe(-120),false);
 assert.equal(nodes.imagePosition.textContent,'2 / '+total);
 nodes.imageNext.onclick();
 assert.equal(pane.dataset.zoomed,'false');
 assert.equal(pane.scrollLeft,0);
 assert.equal(pane.scrollTop,0);
 assert.equal(nodes.imagePosition.textContent,'3 / '+total);
 assert.equal(swipe(112,-2),true);
 assert.equal(nodes.imagePosition.textContent,'2 / '+total);
});
test('image navigation skips videos and never leaves a search result',()=>{
 const media=[
  {name:'LODA one',file:'one.jpg',url:'one.jpg',category:'Content Poster'},
  {name:'LODA video',video:true,url:'movie.mp4',category:'Video'},
  {name:'Different',url:'different.jpg',category:'Content Poster'},
  {name:'LODA two',file:'two.jpg',url:'two.jpg',category:'Content Poster'}
 ];
 const {nodes}=library('all',media);
 nodes.query.value='LODA';nodes.query.oninput();
 nodes.results.children[0].children[0].onclick();
 assert.equal(nodes.imagePosition.textContent,'1 / 2');
 nodes.imageNext.onclick();
 assert.equal(nodes.imageDownload.href,'two.jpg');
 nodes.imageClose.onclick();nodes.imageViewer.onclose();
 nodes.query.value='Different';nodes.query.oninput();
 nodes.results.children[0].children[0].onclick();
 assert.equal(nodes.imagePosition.hidden,true);
 assert.equal(nodes.imagePrev.hidden,true);
 assert.equal(nodes.imageNext.hidden,true);
 nodes.imageNext.onclick();
 assert.equal(nodes.imageDownload.href,'different.jpg');
});
test('switching language translates catalog errors and retry progress without starting a new request',()=>{
 const {context,nodes}=library('posters&group=L&type=cod');
 const {window,document}=context;
 const requests=[];
 document.body={append(script){script.remove=()=>{};requests.push(script);}};
 context.sharedGalleryURL='https://example.org/gallery';
 context.requestUpdates();
 assert.equal(requests[0].crossOrigin,'anonymous');
 requests[0].onerror();
 assert.equal(nodes.syncStatus.children[1].textContent,'retry');
 window.LodaUI.lang='zh';
 window.LodaUI.labels={syncError:'暂时无法加载最新内容。',retry:'重试',loading:'加载中…'};
 window['loda:preferences']();
 assert.equal(nodes.syncStatus.children[0].textContent.trim(),'暂时无法加载最新内容。');
 assert.equal(nodes.syncStatus.children[1].textContent,'重试');
 assert.equal(requests.length,1);
 nodes.syncStatus.children[1].onclick();
 assert.equal(nodes.syncStatus.textContent,'加载中…');
 window.LodaUI.lang='km';
 window.LodaUI.labels={loading:'កំពុងផ្ទុក…'};
 window['loda:preferences']();
 assert.equal(requests.length,2);
 assert.equal(nodes.syncStatus.textContent,'កំពុងផ្ទុក…');
 const request=new URL(requests[1].src).searchParams.get('request');
 window.lodaCatalogUpdates({request,items:[]});
 assert.equal(nodes.syncStatus.textContent,'');
});
test('each local poster appears once across Packages, Standard rates, COD, Branches and Other',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const local=media.filter(m=>!m.deleted&&m.category==='Content Poster'&&m.group==='L'&&m.artworkLang!=='zh').sort((a,b)=>Number(b.artworkLang==='km')-Number(a.artworkLang==='km'));
 const {nodes,context}=library('posters&group=L&sort=km',media);
 const titles=()=>nodes.results.children.map(c=>c.children[1].textContent);
 const pick=key=>nodes.topics.children.find(b=>b.dataset.group===key).onclick();
 assert.equal(nodes['local-packages']['aria-pressed'],'true');
 pick('L');
 assert.equal(nodes.localTypes.hidden,false);
 assert.equal(nodes['local-all-count'].textContent,String(local.length));
 assert.equal(nodes['local-other-label'].textContent,'Other');
 assert.equal(nodes.results.children.length,24);
 const seen=[];
 for(const key of ['packages','rates','cod','branches','other']){
  nodes['local-'+key].onclick();
  const list=local.filter(m=>(m.localType||'other')===key);
  assert.equal(nodes['local-'+key+'-count'].textContent,String(list.length));
  assert.equal(nodes.results.children.length,24);
  for(let i=24;i<list.length;i+=24)nodes.more.onclick();
  assert.equal(nodes.more.hidden,true);
  assert.deepEqual(titles(),Array.from(list,m=>context.Collections.title(m,'en')));
  seen.push(...titles());
  assert.equal(titles().filter(t=>t.startsWith('A74 ')).length,key==='packages'?1:0);
  for(const code of ['A12','A14','C55'])assert.equal(titles().some(t=>t.startsWith(code+' ')),key==='cod');
 }
 nodes['local-all'].onclick();
 for(let i=24;i<local.length;i+=24)nodes.more.onclick();
 assert.equal(nodes.more.hidden,true);
 assert.deepEqual(titles(),Array.from(local,m=>context.Collections.title(m,'en')));
 assert.equal(new Set(titles()).size,local.length);
 assert.deepEqual(seen.sort(),titles().sort());
 nodes['local-cod'].onclick();
 pick('S');assert.equal(nodes['local-cod'].hidden,true);
 assert.equal(nodes['local-deals'].hidden,false);
 pick('L');assert.equal(nodes.status.textContent,nodes['local-packages-count'].textContent+' results');
 selectTab(nodes,'Video');pick('L');
 assert.equal(nodes.localTypes.hidden,true);
});
test('Legacy branch links and search keep the reviewed Khmer branch posters in every UI language',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&group=L&type=branches',media);
 const expected=Array.from({length:45},(_,i)=>i<16?'J'+(84+i):'K'+String(i-15).padStart(2,'0')).filter(code=>code!=='J95').concat(['K76','K89','L11','L12','L21','L79',...Array.from({length:20},(_,i)=>'N'+(48+i)),'P65','P67','P68','P69','P70','U24','U25','U26','U27','U28','U77','U78','U79','W35','W36','W37','W98','Z67','Z68','Z69','Z70','Z71','AB23','AB24','AB25','AB26','AB27','AC22',...'AF96 AF97 AF98 AF99 AG01 AG02 AG03 AG04 AG05 AG06 A68 C52 C53 D08 Z39 AG43 AK51 AK53 AH88 AH89 AH90 AH91 AH92 AH93 AH94 AH95 AH96 AH97 AJ15 AJ16 AJ17 AJ18 AJ19'.split(' '),...Array.from({length:59},(_,i)=>i<18?'AL'+(82+i):'AM'+String(i-17).padStart(2,'0')),...Array.from({length:10},(_,i)=>'AN'+(74+i)),...Array.from({length:10},(_,i)=>'AO'+(75+i))]).sort();
 for(const [lang,label] of [['km','សាខា'],['zh','网点'],['en','Branches']]){
  context.window.LodaUI.lang=lang;context.render();
  assert.equal(nodes['local-branches-label'].textContent,label);
  assert.equal(nodes['local-branches']['aria-pressed'],'true');
  assert.equal(nodes['local-branches-count'].textContent,'210');
  assert.equal(nodes['local-other-count'].textContent,'333');
  assert.equal(nodes['local-all-count'].textContent,'1013');
 }
 const codes=()=>nodes.results.children.map(tile=>tile.children[1].textContent.split(' ')[0]);
 assert.equal(codes().length,24);
 nodes.more.onclick();
 assert.equal(codes().length,48);
 assert.equal(nodes.more.hidden,false);
 while(!nodes.more.hidden)nodes.more.onclick();
 assert.equal(nodes.more.hidden,true);
 assert.deepEqual(codes().sort(),expected);
 nodes['local-other'].onclick();
 while(!nodes.more.hidden)nodes.more.onclick();
 assert.ok(codes().every(code=>!expected.includes(code)));
 nodes.query.value='K29';nodes.query.oninput();
 assert.equal(nodes.empty.hidden,false);
 assert.equal(nodes['local-branches-count'].textContent,'1');
 nodes['local-branches'].onclick();
 assert.equal(context.location.searchParams.get('type'),'branches');
 assert.deepEqual(codes(),['K29']);
 nodes.topics.children.find(b=>b.dataset.group==='E').onclick();
 assert.equal(nodes['local-branches'].hidden,true);
});
test('local package offers stay out of COD even when their artwork mentions COD',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const local=media.filter(m=>m.category==='Content Poster'&&m.group==='L');
 for(const m of local)assert.ok(['packages','rates','cod','branches','other',undefined].includes(m.localType),m.code);
 const {nodes}=library('posters&group=L&type=cod',media);
 for(const code of ['C06','C44','A99','B01','B07','A74']){
  nodes.query.value=code;nodes.query.oninput();
  assert.equal(nodes.results.children.length,0,code);
  assert.equal(nodes['local-packages-count'].textContent,'1',code);
  assert.equal(nodes['local-other-count'].textContent,'0',code);
  assert.equal(nodes['local-all-count'].textContent,'1',code);
 }
 nodes.query.value='F03';nodes.query.oninput();
 assert.equal(nodes.results.children.length,1);
});
test('international shopping posters appear in Shopping and never in Local or its Other tab',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const shopping=library('posters&group=S&type=all',media).nodes;
 const local=library('posters&group=L&type=other',media).nodes;
 assert.equal(shopping.localTypes.hidden,false);
 for(const code of ['B29','B56','B57','B81','B82']){
  shopping.query.value=local.query.value=code;
  shopping.query.oninput();local.query.oninput();
  assert.equal(shopping.results.children.length,1,code);
  assert.equal(local['local-all-count'].textContent,'0',code);
  assert.equal(local['local-other-count'].textContent,'0',code);
  const [item]=media.filter(m=>m.code===code);
  assert.equal(item.group,'S');
  assert.equal(item.url,'media/content/'+code+'.jpg');
  assert.doesNotMatch(item.file,/Local_delivery|Parcel_pickup|Send_parcels/);
  const lib=require('../site/collections.js');
  for(const lang of ['km','en','zh']){
   const name=lib.translatedName(item,lang);
   assert.ok(lib.select(media,'Content Poster','S',name).includes(item));
   if(code==='B29')assert.match(name,/\$0\.17/);
  }
 }
});
test('old promotions URL opens Shopping > Free shipping and subtype links survive filtering and language changes',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&group=D&lang=km&sort=km',media);
 const params=context.location.searchParams;
 const button=g=>nodes.topics.children.find(b=>b.dataset.group===g);
 assert.equal(button('D'),undefined);
 assert.equal(button('S')['aria-pressed'],'true');
 assert.equal(nodes['local-deals']['aria-pressed'],'true');
 assert.equal(params.get('group'),'S');
 assert.equal(params.get('type'),'deals');
 assert.equal(params.get('lang'),'km');
 const deals=media.filter(item=>item.group==='D'&&!item.video&&item.artworkLang!=='zh').sort((a,b)=>Number(b.artworkLang==='km')-Number(a.artworkLang==='km'));
 assert.equal(nodes.status.textContent,deals.length+' results');
 while(!nodes.more.hidden)nodes.more.onclick();
 assert.deepEqual(nodes.results.children.map(c=>c.children[1].textContent),Array.from(deals,m=>context.Collections.title(m,'en')));
 nodes['local-price'].onclick();
 assert.equal(params.get('type'),'price');
 nodes.query.value='D80';nodes.query.oninput();
 assert.equal(nodes['local-price-count'].textContent,'1');
 assert.equal(nodes['local-deals-count'].textContent,'0');
 button('E').onclick();
 assert.equal(params.get('type'),'price');
 assert.equal(params.get('group'),'E');
 assert.equal(nodes['local-deals'].hidden,true);
 assert.equal(nodes['local-highlights'].hidden,true);
 nodes['local-price'].onclick();
 assert.equal(nodes.results.children.length,1);
 nodes.query.value='';nodes.query.oninput();
 assert.equal(nodes['local-zh'],undefined);
 for(const [lang,price] of [['km','តម្លៃ'],['zh','价格'],['en','Prices']]){
  context.window.LodaUI.lang=lang;context.window['loda:preferences']();
  assert.equal(nodes['local-price-label'].textContent,price);
  assert.equal(nodes['local-price']['aria-pressed'],'true');
  assert.equal(nodes['local-price-count'].textContent,'81');
  assert.equal(nodes.empty.hidden,true);
 }
 button('S').onclick();
 assert.equal(nodes['local-all-count'].textContent,'706');
 nodes.query.value='G01';nodes.query.oninput();
 assert.equal(nodes.empty.hidden,false);
 nodes.query.value='';nodes.query.oninput();
 button('all').onclick();
 assert.equal(params.get('group'),'all');
 assert.equal(params.has('type'),false);
 assert.equal(nodes.localTypes.hidden,true);
});
test('Live filters follow the poster language, keep all 37 codes unique and exclude unrelated images',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const km=['C88','C89','C90','C91','C92','C93','C94','C95','D13','K82','L20','U34','U35','U36','U37','U38','W95','Z77','Z78','Z79','Z80','Z81'];
 const zh=['AC98','AC99','AD01','AD02','AD03',...Array.from({length:10},(_,i)=>'H'+(67+i))];
 const codes=[...km,...zh];
 for(const [group,expected] of [['commerce',km],['zh',zh]]){
  const {nodes,context}=library('posters&group='+group+'&type=live&lang=km&sort=az',media);
  const shown=()=>nodes.results.children.map(c=>c.children[1].textContent.split(' ')[0]);
  for(const [lang,label] of [['km','ផ្សាយផ្ទាល់'],['zh','直播'],['en','Live']]){
   context.window.LodaUI.lang=lang;context.render();
   assert.equal(nodes['local-live-label'].textContent,label);
   assert.equal(nodes['local-live']['aria-pressed'],'true');
   assert.equal(nodes['local-live-count'].textContent,String(expected.length));
   assert.deepEqual(shown(),expected);
  }
  nodes['local-'+(group==='commerce'?'ecommerce':'shopping')].onclick();
  nodes.query.value=expected[0];nodes.query.oninput();
  assert.equal(nodes.empty.hidden,false);
  nodes['local-live'].onclick();
  assert.equal(context.location.searchParams.get('type'),'live');
  assert.equal(context.location.searchParams.get('group'),group);
  assert.deepEqual(shown(),[expected[0]]);
  nodes.query.value='';nodes.query.oninput();
  nodes.results.children[0].children[0].onclick();
  assert.equal(nodes.imagePosition.textContent,'1 / '+expected.length);
  nodes.imageClose.onclick();nodes.imageViewer.onclose();
  for(const key of ['L','E']) {
   nodes.topics.children.find(b=>b.dataset.group===key).onclick();
   assert.equal(nodes['local-live'].hidden,true);
  }
 }
 const {nodes}=library('posters&group=all',media);
 nodes.query.value='直播';nodes.query.oninput();
 while(!nodes.more.hidden)nodes.more.onclick();
 // Keyword matches also include e-commerce and package artwork mentioning livestreams.
 assert.deepEqual(nodes.results.children.map(c=>c.children[1].textContent.split(' ')[0]).sort(),[...codes,'AO70','AE69','AF05','AF22','AF28','AG29','W96','W97','Z58'].sort());
 const live=Array.from(media.filter(m=>m.posterType==='live'));
 assert.deepEqual(live.map(m=>m.code).sort(),[...codes].sort());
 for(const item of live){
  assert.equal(item.group,'commerce');
  assert.equal(item.category,'Content Poster');
  assert.equal(item.artworkLang,km.includes(item.code)?'km':'zh');
 }
});
test('Live / E-commerce has its own entry, empty state and compatible shopping links',()=>{
 const catalog=vm.runInNewContext(site('data.js')+';catalog.media');
 const shop=library('posters&group=commerce&type=ecommerce&sort=az',catalog).nodes;
 assert.deepEqual(shop.results.children.map(card=>card.children[1].textContent.split(' ')[0]),['U29','U30','U31','U32','U33','W96','W97','Z72','Z73','Z74','Z75','Z76']);
 assert.equal(shop.empty.hidden,true);
 const media=catalog.filter(x=>x.posterType!=='ecommerce');
 const {nodes,context}=library('posters&group=S&type=live&lang=km&theme=dark&sort=az',media);
 const btn=g=>nodes.topics.children.find(b=>b.dataset.group===g);
 const params=context.location.searchParams;
 for(const [key,value] of Object.entries({group:'commerce',type:'live',lang:'km',theme:'dark',sort:'az'})){
  assert.equal(params.get(key),value);
 }
 assert.equal(btn('commerce')['aria-pressed'],'true');
 assert.equal(nodes.status.textContent,'22 results');
 assert.equal(nodes['local-ecommerce-count'].textContent,'0');
 nodes['local-ecommerce'].onclick();
 assert.equal(params.get('type'),'ecommerce');
 assert.equal(nodes.empty.hidden,false);
 assert.equal(nodes.results.children.length,0);
 for(const [lang,main,sub,empty] of [
   ['km','ផ្សាយផ្ទាល់ / ពាណិជ្ជកម្មអេឡិចត្រូនិក','ពាណិជ្ជកម្មអេឡិចត្រូនិក','មិនទាន់មាន'],
   ['en','Live / E-commerce','E-commerce','No e-commerce'],
   ['zh','直播 / 电商','电商','暂无电商']
 ]){
  context.window.LodaUI.lang=lang;context.render();
  assert.equal(btn('commerce').textContent,main);
  assert.equal(nodes['local-ecommerce-label'].textContent,sub);
  assert.ok(nodes.empty.textContent.startsWith(empty));
 }
 assert.equal(library(context.location.search,media).nodes['local-ecommerce']['aria-pressed'],'true');
 nodes['local-all'].onclick();
 assert.equal(nodes.status.textContent,'22 results');
 btn('S').onclick();
 assert.equal(nodes['local-live'].hidden,true);
 assert.equal(nodes['local-ecommerce'].hidden,true);
 assert.equal(nodes['local-deals']['aria-pressed'],'true');
 nodes['local-all'].onclick();
 nodes.query.value='C88';nodes.query.oninput();
 assert.equal(nodes.results.children.length,0);
 btn('commerce').onclick();
 assert.equal(nodes['local-live']['aria-pressed'],'true');
 assert.equal(nodes.results.children.length,1);
 const future={...media.find(x=>x.code==='C88'),code:'Z01',posterType:'ecommerce'};
 const populated=library('posters&group=commerce&type=ecommerce',[...media,future]).nodes;
 assert.equal(populated.empty.hidden,true);
 assert.equal(populated['local-all-count'].textContent,'23');
 assert.equal(populated['local-live-count'].textContent,'22');
 assert.equal(populated['local-ecommerce-count'].textContent,'1');
 assert.equal(populated.results.children.length,1);
 assert.ok(populated.results.children[0].children[1].textContent.startsWith('Z01 '));
});
test('both legacy Chinese links preserve search parameters and select the right Chinese service',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 for(const [old,key,count,code] of [['S','shopping',317,'G46'],['E','express',374,'F98']]){
  const {nodes,context}=library('posters&group='+old+'&type=zh&lang=km&theme=dark&sort=az',media);
  const params=context.location.searchParams;
  assert.equal(params.get('group'),'zh');
  assert.equal(params.get('type'),key);
  assert.equal(params.get('lang'),'km');
  assert.equal(params.get('theme'),'dark');
  assert.equal(params.get('sort'),'az');
  assert.equal(nodes['local-'+key]['aria-pressed'],'true');
  assert.equal(nodes['local-'+key+'-count'].textContent,String(count));
  assert.equal(nodes['local-all-count'].textContent,'1300');
  nodes.query.value=code;nodes.query.oninput();
  assert.equal(nodes.results.children.length,1);
  assert.equal(nodes['local-'+key+'-count'].textContent,'1');
 }
});
test('Chinese filters stay in sync with search, visibility, URL and image previews',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&group=zh&type=local&lang=zh&sort=az',media);
 const params=context.location.searchParams;
 assert.equal(nodes['local-local']['aria-pressed'],'true');
 const seen=new Set();
 for(const [key,count,code] of [['local',276,'G66'],['shopping',317,'G55'],['live',15,'H76'],['express',374,'G40'],['air',106,'G04'],['jkv',212,'H01']]){
  nodes['local-'+key].onclick();
  assert.equal(params.get('type'),key);
  assert.equal(params.get('group'),'zh');
  assert.equal(nodes['local-'+key+'-count'].textContent,String(count));
  while(!nodes.more.hidden)nodes.more.onclick();
  assert.equal(nodes.results.children.length,count);
  const codes=nodes.results.children.map(c=>c.children[1].textContent.split(' ')[0]);
  assert.deepEqual(codes,codes.slice().sort());
  for(const value of codes){assert.ok(!seen.has(value));seen.add(value);}
  nodes.results.children[0].children[0].onclick();
  assert.equal(nodes.imagePosition.textContent,'1 / '+count);
  nodes.imageClose.onclick();nodes.imageViewer.onclose();
  nodes.query.value=code;nodes.query.oninput();
  assert.equal(nodes.status.textContent,'1 results');
  assert.equal(nodes['local-all-count'].textContent,'1');
  nodes.query.value='';nodes.query.oninput();
 }
 assert.equal(seen.size,1300);
 context.applySnapshot({overrides:{'static:media/content/H01.jpg':{deleted:true}}});
 assert.equal(nodes['local-jkv-count'].textContent,'211');
 assert.equal(nodes['local-all-count'].textContent,String(seen.size-1));
 nodes['local-all'].onclick();assert.equal(params.get('type'),'all');
});
test('Air freight filters separate the two languages and exclude combined transport posters',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const km=['A49','A50','A51','A52','A53','B24','B25','B26','C11','C63','C64','C65','C66',...Array.from({length:15},(_,i)=>'M'+(67+i)),'T43','T44','T46','T47','X08','X09','X10','X75','X76','X77','X78','X79','Y86','Y87','Y88','Y89','Y90','AA72','AA73','AA74','AA75','AA76','AA77','AA78','AA79','AA80','AA81','AA82','AA83','AA84','AA85','AA86','AA87','AA88','AA89','AA90','AA91','AC19','AF57','AF66'];
 const zh=['AN25','AN32','AO31','AI46','G04','G05','G06','G07','G08','G09','G10','G11','G19','G20','G23','G24','G33','G41','G42','G43','G44','G45','H47','H48','I68','I69','I70','I72','I75','I98','I99','J01','J02','J03','J04','J05','J06','J07','J08','L38','L39','L40','L41','L42','L43','L44','L45','L46','L47','L64',...Array.from({length:30},(_,i)=>'O'+(59+i)),'AD39','AD40','AD41','AD42','AD43','AD54','AD55','AD56','AD57','AD58','AD59','AD60','AD61','AD62','AD63','AD64','AD65','AD66','AD67','AD68','AD69','AD70','AD71','AD72','AD73','AF90'];
 const combined=['A28','B83','B84','B93','C75','E85','E98'];
 for(const [group,expected,counts] of [
  ['E',km.sort(),{price:81,air:68,jkv:228,other:234,all:611}],
  ['zh',zh.sort(),{express:374,air:106,shopping:317,live:15,local:276,jkv:212,all:1300}]
 ]){
  const {nodes,context}=library('posters&group='+group+'&type=air&lang=km&sort=az',media);
  const shown=()=>{
   while(!nodes.more.hidden)nodes.more.onclick();
   return nodes.results.children.map(row=>row.children[1].textContent.split(' ')[0]);
  };
  for(const [lang,label] of [['km','ដឹកតាមអាកាស'],['en','Air freight'],['zh','空运']]){
   context.window.LodaUI.lang=lang;context.window['loda:preferences']();
   assert.equal(nodes['local-air-label'].textContent,label);
   assert.equal(nodes['local-air']['aria-pressed'],'true');
   assert.deepEqual(shown(),expected);
  }
  for(const [key,count] of Object.entries(counts)){
   nodes['local-'+key].onclick();
   assert.equal(nodes['local-'+key+'-count'].textContent,String(count));
   const cards=shown();
   assert.equal(cards.length,count);
   assert.deepEqual(cards.filter(c=>expected.includes(c)),['air','all'].includes(key)?expected:[]);
   if(key==='price')assert.ok(cards.includes('B51'));
   if(key==='other')assert.deepEqual(cards.filter(c=>combined.includes(c)),combined);
   if(key==='express')assert.ok(['F11','G13','G14','G25','H49','I86'].every(c=>cards.includes(c)));
  }
  nodes['local-air'].onclick();
  assert.equal(context.location.searchParams.get('type'),'air');
  assert.equal(context.location.searchParams.get('group'),group);
  for(const code of [...combined,'B51','G13','G14','V01',group==='E'?'G04':'C64']){
   nodes.query.value=code;nodes.query.oninput();
   assert.equal(nodes.empty.hidden,false,code);
  }
  const last=expected.at(-1);
  nodes.query.value=last;nodes.query.oninput();assert.deepEqual(shown(),[last]);
  nodes.query.value='';nodes.query.oninput();
  nodes.results.children[0].children[0].onclick();
  assert.equal(nodes.imagePosition.textContent,'1 / '+expected.length);
  nodes.imageNext.onclick();assert.equal(nodes.imageDownload.href,'media/content/'+expected[1]+'.jpg');
  nodes.imageClose.onclick();nodes.imageViewer.onclose();
  nodes.topics.children.find(b=>b.dataset.group===(group==='E'?'zh':'E')).onclick();
  assert.equal(context.location.searchParams.get('type'),group==='E'?'express':'price');
 }
});
test('Chinese poster links open Express by default while explicit subcategories take precedence',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 for(const [suffix,key,count] of [['','express',374],['&type=unknown','express',374],['&type=air','air',106],['&type=shopping','shopping',317],['&type=live','live',15],['&type=all','all',1300]]){
  const {nodes}=library('posters&group=zh&sort=az'+suffix,media);
  assert.equal(nodes['local-'+key]['aria-pressed'],'true');
  assert.equal(nodes.status.textContent,count+' results');
 }
});
test('JP/KR/VN combines all three routes under Express, with localised labels, counts and deep links',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&group=E&type=jkv&lang=km',media);
 const params=context.location.searchParams;
 for(const [lang,label] of [['km','ជប៉ុន/កូរ៉េ/វៀតណាម'],['en','JP/KR/VN'],['zh','日韩越']]){
  context.window.LodaUI.lang=lang;context.window['loda:preferences']();
  assert.equal(nodes['local-jkv-label'].textContent,label);
  assert.equal(nodes['local-jkv']['aria-pressed'],'true');
  assert.equal(nodes['local-jkv'].hidden,false);
  assert.equal(nodes['local-jkv-count'].textContent,'228');
  assert.equal(nodes['local-all-count'].textContent,'611');
  assert.equal(params.get('type'),'jkv');
 }
 while(!nodes.more.hidden)nodes.more.onclick();
 assert.deepEqual(nodes.results.children.map(c=>c.children[1].textContent.split(' ')[0]).sort(),
   ['AG64','AI56',...Array.from({length:81},(_,n)=>'F'+(n+12)),'K30','L13','L14','L15','L17','L72','L73','L74',...["M82","M83","M84","M85","M86","M87","M88","M89","M90","M91","M92","M93","M94","M95","M96","M97","M98","M99","N01","N02","N03","N04","N05","N06","N07","N08","N09","N10","N11","N12","N13","N14","N15","N16","N17","N18","N19","N20","N21","N22","N23","N24","N25","N26","N27","P45","P46","P47","P48","P49","P50","P51","P52","P53","P54","P55"],...Array.from({length:20},(_,i)=>'T'+(53+i)),'X11','X12','X13','X14','X15','X16','X17','X18','X19','X80','X81','X82','X83','X84','X85','X86','X87','X88','X89','X90','X91','X92','X93','X94','Y96','Y97','Y98','Y99','Z01','Z02','Z03','Z04','Z05','Z06','Z07','Z08','Z09','Z10','Z11','Z12','Z13','Z14','Z15','Z16','AB08','AB09','AB10','AB11','AB12','AB13','AB14','AB15','AB16','AB17','AB18','AB19','AB20','AB21','AB22','AC18','AF55'].sort());
 nodes.query.value='F12';nodes.query.oninput();
 assert.equal(nodes['local-jkv-count'].textContent,'1');
 for(const key of ['price','other'])assert.equal(nodes['local-'+key+'-count'].textContent,'0');
 nodes['local-all'].onclick();
 assert.equal(params.get('type'),'all');
 nodes['local-jkv'].onclick();
 assert.equal(params.get('type'),'jkv');
 nodes.topics.children.find(b=>b.dataset.group==='S').onclick();
 assert.equal(nodes['local-jkv'].hidden,true);
 assert.equal(params.get('type'),'deals');
 assert.equal(nodes.results.children.length,0);
});
test('new posters use explicit language and rate metadata and ignore unrelated type links',()=>{
 const media=['S','E'].map(group=>({name:group,category:'Content Poster',url:group+'.jpg',group,posterType:'zh'}));
 media.push({name:'Rate',category:'Content Poster',url:'rate.jpg',group:'E',sharedPrice:true});
 for(const group of ['S','E']){
  const {nodes}=library('posters&group='+group+'&type=zh',media);
  assert.equal(nodes.results.children.length,1);
  assert.equal(nodes.results.children[0].children[1].textContent,group);
  assert.equal(nodes['local-price'].hidden,true);
  assert.equal(nodes['local-all-count'].textContent,'2');
  const service=library('posters&group='+group+'&type=price',media).nodes;
  assert.equal(service['local-price-count'].textContent,'1');
  assert.equal(service['local-all-count'].textContent,'1');
 }
 assert.equal(library('posters&group=E&type=deals',media).nodes.results.children.length,1);
});
test('Other includes untagged local posters, accepts old notice links and respects search',()=>{
 const media=[{code:'X01',name:'New poster',category:'Content Poster',group:'L',url:'x.jpg'},
  {code:'X02',name:'Package',category:'Content Poster',group:'L',url:'y.jpg',localType:'packages'}];
 const {nodes,context}=library('posters&group=L&type=notices',media);
 assert.equal(nodes.results.children.length,1);
 assert.equal(nodes.results.children[0].children[1].textContent,'New poster');
 for(const [lang,label] of [['km','ផ្សេងៗ'],['zh','其它'],['en','Other']]){
  context.window.LodaUI.lang=lang;context.render();
  assert.equal(nodes['local-other-label'].textContent,label);
  assert.equal(nodes.results.children.length,1);
 }
 nodes.query.value='X02';nodes.query.oninput();
 assert.equal(nodes.empty.hidden,false);
 assert.equal(nodes['local-other-count'].textContent,'0');
});
test('Chinese captions are searchable by translated title and copy the original post',async()=>{
 const {nodes,context,buttons,items,clipboard}=library();
 context.window.LodaUI.lang='zh';context.render();
 const item=items.find(x=>x.code==='CAP03');
 const title=context.Collections.translatedName(item,'zh');
 assert.match(title,/\p{Script=Han}/u);
 nodes.query.value=title;nodes.query.oninput();
 assert.equal(nodes.results.children.length,1);
 const [read,copy]=buttons(0);
 assert.equal(copy.textContent,'复制文案');
 read.onclick();
 assert.equal(nodes.captionTitle.textContent,item.code+' · '+title);
 await nodes.captionCopy.onclick();
 assert.equal(clipboard.pop(),item.text);
});
test('poster type counts follow search and visibility changes, including empty results',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&group=L&type=cod',media);
 assert.equal(nodes.status.textContent,nodes['local-cod-count'].textContent+' results');
 nodes.query.value='E97';nodes.query.oninput();
 assert.equal(nodes.empty.hidden,false);
 assert.equal(nodes['local-all-count'].textContent,'1');
 assert.equal(nodes['local-packages-count'].textContent,'1');
 assert.equal(nodes['local-cod-count'].textContent,'0');
 nodes['local-packages'].onclick();
 assert.equal(nodes.results.children.length,1);
 assert.equal(nodes.more.hidden,true);
 context.applySnapshot({overrides:{'static:media/content/E97.jpg':{deleted:true}}});
 assert.equal(nodes['local-all-count'].textContent,'0');
 assert.equal(nodes.empty.hidden,false);
});
test('scrolling near the end appends one batch without replacing players and stops at the last item',()=>{
 const media=Array.from({length:53},(_,i)=>({name:'Video '+i,category:'Video',video:true,url:i+'.mp4'}));
 let observer,observations=0;
 class Observer{
  constructor(notify){this.notify=notify;observer=this;}
  observe(target){this.target=target;observations++;}
  disconnect(){this.target=null;}
 }
 const {nodes}=library('videos&group=all',media,Observer);
 const {results,more}=nodes,player=results.children[0].children[0];
 assert.equal(observer.target,more);
 observer.notify([{isIntersecting:false}]);
 assert.equal(results.children.length,24);
 observer.notify([{isIntersecting:true}]);
 assert.equal(results.children.length,48);
 assert.equal(observations,2,'recheck the end marker even if it stayed in view');
 assert.equal(results.children[0].children[0],player);
 observer.notify([{isIntersecting:true}]);
 assert.deepEqual(results.children.map(c=>c.children[0].src),media.map(m=>m.url));
 assert.equal(more.hidden,true);
 assert.equal(observer.target,null);
});
test('stale scroll notifications cannot extend a new search, sort or hidden library',()=>{
 const media=Array.from({length:60},(_,i)=>({name:'Branch '+i,category:'Agency Profile',url:i+'.webp'}));
 let observer;
 class Observer{
  constructor(notify){observer=()=>notify([{isIntersecting:true}]);}
  observe(){}
  disconnect(){}
 }
 const {nodes,context}=library('profiles',media,Observer);
 const stale=observer;
 stale();
 assert.equal(nodes.results.children.length,48);
 nodes.query.value='Branch';nodes.query.oninput();
 stale();
 assert.equal(nodes.results.children.length,24);
 observer();
 assert.equal(nodes.results.children.length,48);
 const beforeSort=observer;
 nodes.profileSort.onchange();
 beforeSort();
 assert.equal(nodes.results.children.length,24);
 context.sharedGalleryURL='https://example.org/gallery';
 nodes.community.onclick();
 observer();
 assert.equal(nodes.results.children.length,24);
});
test('the manual button works without IntersectionObserver and resets with a filter',()=>{
 const media=Array.from({length:49},(_,i)=>({name:'Poster '+i,category:'Content Poster',group:i<30?'L':'S',url:i+'.jpg'}));
 const {nodes}=library('posters&group=all',media);
 nodes.more.onclick();
 assert.equal(nodes.results.children.length,48);
 nodes.topics.children.find(b=>b.dataset.group==='L').onclick();
 nodes['local-all'].onclick();
 assert.equal(nodes.results.children.length,24);
 nodes.more.onclick();
 assert.equal(nodes.results.children.length,30);
 assert.equal(nodes.more.hidden,true);
});
test('unrelated sync preserves video and tutorial players while moderation still applies',()=>{
 for(const [view,category] of [['videos','Video'],['tutorials','Video ការប្រើប្រាស់ APP LODA']]){
  const item={name:'Example',video:true,group:'L',category,url:'media/test.mp4',file:'test.mp4'};
  const {nodes,context}=library(view,[item]);
  const player=nodes.results.children[0].children[0];
  assert.equal(player.tag,'video');
  context.applySnapshot({items:[{id:'other',category:'Content Poster',url:'other.jpg'}]});
  assert.equal(nodes.results.children[0].children[0],player);
  context.applySnapshot({overrides:{['static:'+item.url]:{deleted:true}}});
  assert.equal(nodes.results.children.length,0);
 }
});
test('Caption is a searchable text category with bilingual titles and no download links',()=>{
 const {nodes,items,buttons}=library();
 assert.equal(nodes.filters.children.find(b=>b['aria-pressed']==='true').textContent,'Caption');
 assert.equal(nodes.profileSort.hidden,true);
 assert.equal(nodes.topics.hidden,true);
 assert.equal(nodes.results.children.length,items.length);
 assert.equal(new Set(items.map(x=>x.code)).size,items.length);
 for(const [i,item] of items.entries()){
  assert.match(item.km,/[\u1780-\u17ff]/);
  assert.match(item.en,/[A-Za-z]/);
  assert.equal(nodes.results.children[i].children[1].textContent,item.text);
  assert.deepEqual(buttons(i).map(b=>b.tag),['button','button']);
 }
 for(const query of ['cap 03','designated bank','តម្លៃផ្ញើក្នុងស្រុក']){
  nodes.query.value=query;nodes.query.oninput();
  assert.equal(nodes.results.children.length,1);
  assert.equal(nodes.results.children[0].children[1].textContent,items.find(x=>x.code==='CAP03').text);
 }
 nodes.query.value='unknown caption xyz';nodes.query.oninput();
 assert.equal(nodes.empty.hidden,false);
});
test('both copy buttons use the complete original post, including line breaks and links',async()=>{
 const {nodes,items,buttons,clipboard}=library();
 for(const [i,item] of items.entries()){
  const [read,copy]=buttons(i);
  await copy.onclick();
  assert.equal(clipboard.pop(),item.text);
  read.onclick();
  assert.equal(nodes.captionBody.textContent,item.text);
  await nodes.captionCopy.onclick();
  assert.equal(clipboard.pop(),item.text);
  nodes.captionClose.onclick();
 }
});
test('clipboard denial selects the full caption and a delayed response cannot replace another post',async()=>{
 const {nodes,context,items,buttons}=library();
 context.navigator.clipboard=undefined;
 await buttons(0)[1].onclick();
 assert.equal(nodes.captionReader.open,true);
 assert.equal(context.window.selected,items[0].text);
 assert.match(nodes.captionHelp.textContent,/manually/);
 let deny;
 context.navigator.clipboard={writeText:()=>new Promise((_,reject)=>{deny=reject;})};
 const pending=nodes.captionCopy.onclick();
 nodes.captionClose.onclick();
 buttons(1)[0].onclick();
 deny(new Error('Denied'));await pending;
 assert.equal(nodes.captionBody.textContent,items[1].text);
 assert.equal(nodes.captionHelp.textContent,'');
});
test('the Chinese guide stays first in tutorials without bypassing search or hidden items',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const guide=media.find(m=>m.code==='V85');
 const others=Array.from(media).filter(m=>m.category===guide.category&&m!==guide);
 const {nodes}=library('tutorials',[...others,guide]);
 const sources=()=>nodes.results.children.map(card=>card.children[0].src);
 assert.deepEqual(sources(),[guide.url,...others.map(m=>m.url)]);
 nodes.query.value=guide.code;nodes.query.oninput();
 assert.deepEqual(sources(),[guide.url]);
 nodes.query.value=others[0].code;nodes.query.oninput();
 assert.deepEqual(sources(),[others[0].url]);
 const hidden=library('tutorials',[{...guide,deleted:true},...others]);
 assert.deepEqual(hidden.nodes.results.children.map(card=>card.children[0].src),others.map(m=>m.url));
 for(const view of ['videos&group=all','videos&group=zh']){
  const clips=library(view,media).nodes;
  while(!clips.more.hidden)clips.more.onclick();
  const urls=clips.results.children.map(card=>card.children[0].src);
  const expected=Array.from(media).filter(m=>!m.deleted&&m.category==='Video'&&(view==='videos&group=all'||m.artworkLang==='zh'));
  assert.deepEqual(new Set(urls),new Set(expected.map(m=>m.url)));
  assert.equal(urls.length,expected.length);
  assert.equal(urls.includes(guide.url),false);
  for(const text of [guide.code,guide.zh]){
   clips.query.value=text;clips.query.oninput();
   assert.equal(clips.results.children.length,0);
  }
  assert.equal(urls.some(url=>others.some(m=>m.url===url)),false);
  assert.equal(library(view,[{...guide,deleted:true}]).nodes.results.children.length,0);
 }
 assert.equal(library('videos&group=L',[guide]).nodes.results.children.length,0);
});

test('visitors can prioritise Khmer artwork in every UI language without hiding other versions',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&group=all&sort=km',media);
 const rows=context.Collections.select(media,'Content Poster','all','');
 const km=rows.filter(m=>m.artworkLang==='km'),others=rows.filter(m=>m.artworkLang!=='km');
 assert.ok(km.length&&others.length);
 assert.ok(rows.every(m=>m.artworkLang&&Number.isFinite(Date.parse(m.publishedAt))));
 assert.equal(nodes.posterSort.hidden,false);
 assert.equal(nodes.posterSort.value,'km');
 assert.equal(nodes.profileSort.hidden,true);
 for(const [lang,option] of [['km','បង្ហាញខ្មែរមុន'],['en','Khmer first'],['zh','柬文版优先']]){
  context.window.LodaUI.lang=lang;context.render();
  assert.equal(nodes.posterSort.options.find(o=>o.value==='km').textContent,option);
  while(!nodes.more.hidden)nodes.more.onclick();
  assert.deepEqual(nodes.results.children.map(c=>c.children[1].textContent),[...km,...others].map(m=>context.Collections.title(m,lang)));
 }
 selectTab(nodes,'Agency Profile');
 assert.equal(nodes.posterSort.hidden,true);
 assert.equal(nodes.profileSort.hidden,false);
});
test('poster code and first publication sorts apply before pagination, filtering, and preview navigation',()=>{
 const media=[['B10','2026-12-16'],['B2','2026-12-14'],['A01','2026-12-15'],['A02',null]].map(([code,publishedAt])=>({
  category:'Content Poster',group:'E',code,name:code,url:code+'.jpg',posterType:'other',publishedAt
 }));
 const {nodes,context}=library('posters&group=E&type=other&lang=en&sort=az',media);
 const titles=()=>nodes.results.children.map(c=>c.children[1].textContent);
 const choose=key=>{nodes.posterSort.value=key;nodes.posterSort.onchange();};
 const params=context.location.searchParams;
 assert.deepEqual(titles(),['A01','A02','B2','B10']);
 choose('newest');
 assert.deepEqual(titles(),['B10','A01','B2','A02']);
 assert.equal(params.get('sort'),'newest');
 assert.equal(params.get('type'),'other');
 assert.equal(params.get('group'),'E');
 assert.equal(params.get('lang'),'en');
 nodes.results.children[0].children[0].onclick();nodes.imageNext.onclick();
 assert.equal(nodes.imageDownload.href,'A01.jpg');
 nodes.imageClose.onclick();nodes.imageViewer.onclose();
 choose('oldest');
 assert.deepEqual(titles(),['B2','A01','B10','A02']);
 nodes.query.value='B';nodes.query.oninput();
 assert.deepEqual(titles(),['B2','B10']);
 selectTab(nodes,'Video');
 assert.equal(params.has('sort'),false);
 assert.equal(nodes.posterSort.hidden,true);
 selectTab(nodes,'Content Poster');
 assert.equal(params.get('sort'),'oldest');
 choose('km');assert.equal(params.get('sort'),'km');
});
test('revised Khmer small-parcel rates refresh thumbnails and downloads without changing override keys',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters',media);
 for(const m of media.filter(m=>m.artworkLang==='km')){
  for(const lang of ['km','zh','en'])assert.doesNotMatch(context.Collections.title(m,lang),/\$0\.14\b/);
 }
 const sample=media.find(m=>m.code==='D85');
 for(const lang of ['km','zh','en'])assert.match(context.Collections.title(sample,lang),/\$0\.17\b/);
 nodes.query.value=sample.code;nodes.query.oninput();
 const trigger=nodes.results.children[0].children[0];
 assert.ok(sample.assetVersion);
 assert.equal(trigger.children[0].src,sample.thumbnail+'?v='+sample.assetVersion);
 trigger.onclick();
 assert.equal(nodes.imageDownload.href,sample.url+'?v='+sample.assetVersion);
 assert.match(nodes.imageDownload.download,/0_17/);
 context.applySnapshot({overrides:{['static:'+sample.url]:{deleted:true}}});
 assert.equal(nodes.results.children.length,0);
});

test('Chinese-first uses the artwork language, keeps every poster, and survives switching tabs and language',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&sort=zh&lang=km',media);
 const rows=Array.from(context.Collections.select(media,'Content Poster','all',''));
 const ordered=[...rows.filter(m=>m.artworkLang==='zh'),...rows.filter(m=>m.artworkLang!=='zh')];
 assert.equal(nodes.posterSort.value,'zh');
 for(const [lang,label] of [['km','បង្ហាញភាសាចិនមុន'],['zh','中文版优先'],['en','Chinese first']]){
  context.window.LodaUI.lang=lang;context.render();
  assert.equal(nodes.posterSort.options.find(o=>o.value==='zh').textContent,label);
  while(!nodes.more.hidden)nodes.more.onclick();
  assert.deepEqual(nodes.results.children.map(c=>c.children[1].textContent),ordered.map(m=>context.Collections.title(m,lang)));
 }
 nodes.topics.children.find(b=>b.dataset.group==='E').onclick();
 nodes['local-jkv'].onclick();
 nodes.query.value='F12';nodes.query.oninput();
 assert.equal(nodes.results.children.length,1);
 selectTab(nodes,'Video');
 assert.equal(nodes.mediaSort.value,'km');
 selectTab(nodes,'Content Poster');
 assert.equal(nodes.posterSort.value,'zh');
 assert.equal(context.location.searchParams.get('sort'),'zh');
});
test('video orders use the clip language and first publication, keeping groups, playback links and the search intact',()=>{
 const media=[['V02','km','2026-12-16'],['V10','zh','2026-12-12'],['V03','und','2026-12-13']].map(([code,artworkLang,publishedAt])=>({
  name:code,video:true,group:'S',code,url:code+'.mp4',category:'Video',artworkLang,publishedAt,zh:'中文译名'
 }));
 media.push({...media[0],code:'V09',group:'L',url:'V09.mp4',name:'Local'});
 const {nodes,context}=library('videos&group=S&sort=zh&lang=en',media);
 const sources=()=>nodes.results.children.map(c=>c.children[0].src);
 const sort=nodes.mediaSort;
 assert.equal(sort.hidden,false);
 const pick=key=>nodes.topics.children.find(n=>n.dataset.group===key).onclick();
 assert.deepEqual(sources(),['V02.mp4','V03.mp4']);
 pick('all');
 assert.deepEqual(sources(),['V10.mp4','V02.mp4','V03.mp4','V09.mp4']);
 pick('zh');
 assert.deepEqual(sources(),['V10.mp4']);
 pick('S');
 for(const [value,first] of [['km','V02'],['az','V02'],['za','V03'],['newest','V02'],['oldest','V03']]){
  sort.value=value;sort.onchange();
  assert.equal(sources()[0],first+'.mp4');
  assert.equal(context.location.searchParams.get('group'),'S');
  assert.equal(context.location.searchParams.get('lang'),'en');
 }
 nodes.query.value='V03';nodes.query.oninput();
 assert.deepEqual(sources(),['V03.mp4']);
});
test('tutorial pin is the default and explicit sorts can be reversed without affecting captions or profile orders',async()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context,items,buttons,clipboard}=library('tutorials',media);
 const pick=(node,value)=>{node.value=value;node.onchange();};
 const card=()=>nodes.results.children[0];
 assert.match(card().children[0].src,/V85\.mp4$/);
 pick(nodes.mediaSort,'km');assert.doesNotMatch(card().children[0].src,/V85\.mp4$/);
 pick(nodes.mediaSort,'zh');assert.match(card().children[0].src,/V85\.mp4$/);
 selectTab(nodes,'Caption');
 assert.equal(nodes.mediaSort.value,'default');
 assert.equal(nodes.mediaSort.options.some(o=>o.value==='zh'),false);
 for(const [order,index] of [['za',items.length-1],['oldest',0],['newest',items.length-1],['az',0]]){
  pick(nodes.mediaSort,order);
  await buttons(0)[1].onclick();
  assert.equal(clipboard.pop(),items[index].text);
 }
 selectTab(nodes,'Agency Profile');
 assert.equal(nodes.mediaSort.hidden,true);
 assert.equal(nodes.profileSort.hidden,false);
 for(const value of ['asc','desc','name','zh','km','oldest','newest']){
  pick(nodes.profileSort,value);assert.equal(context.location.searchParams.get('sort'),value);
  if(value==='zh')assert.match(card().children[1].textContent,/\p{Script=Han}/u);
 }
 selectTab(nodes,'Video ការប្រើប្រាស់ APP LODA');
 assert.equal(nodes.mediaSort.value,'zh');
 pick(nodes.mediaSort,'default');
 assert.match(card().children[0].src,/V85\.mp4$/);
 assert.equal(context.location.searchParams.has('sort'),false);
});
test('every static library item has a publication date, and video language tags refer to the video itself',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const captions=vm.runInNewContext(site('captions.js')+';captionLibrary');
 for(const item of [...media,...captions]){
  assert.ok(Number.isFinite(Date.parse(item.publishedAt)),item.url||item.code);
  if(item.video)assert.ok(['km','zh','en','und'].includes(item.artworkLang),item.code);
 }
 assert.equal(media.find(x=>x.code==='V85').artworkLang,'zh');
});
test('Chinese first never hides Khmer videos when a selection has no Chinese version',()=>{
 const media=[{name:'Demo',video:true,artworkLang:'km',category:'Video',url:'demo.mp4'}];
 const {context,nodes}=library('videos&group=all&sort=zh',media);
 assert.match(nodes.status.textContent,/No Chinese versions/);
 context.window.LodaUI.lang='zh';context.render();
 assert.match(nodes.status.textContent,/暂无中文版/);
 assert.equal(nodes.results.children[0].children[0].src,'demo.mp4');
 nodes.mediaSort.value='km';nodes.mediaSort.onchange();
 assert.doesNotMatch(nodes.status.textContent,/暂无中文版/);
});
test('reload keeps other library tab orders while explicit and fresh URLs keep their own defaults',()=>{
 const {nodes,context}=library('posters&sort=zh');
 selectTab(nodes,'Video');
 nodes.mediaSort.value='az';nodes.mediaSort.onchange();
 const state=context.history.state;
 const reload=library('videos&sort=az',[],undefined,state);
 assert.equal(reload.nodes.mediaSort.value,'az');
 selectTab(reload.nodes,'Content Poster');
 assert.equal(reload.nodes.posterSort.value,'zh');
 assert.equal(library('posters',[],undefined,state).nodes.posterSort.value,'newest');
 assert.equal(library('posters&sort=newest',[],undefined,state).nodes.posterSort.value,'newest');
});

test('Chinese is a top-level poster filter with stable links, search, preview and downloads',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&group=zh&type=all&lang=km&theme=dark',media);
 const button=g=>nodes.topics.children.find(b=>b.dataset.group===g);
 assert.equal(nodes.topics.children.at(-3),button('zh'));
 assert.equal(nodes.topics.children.at(-2),button('P'));
 assert.equal(nodes.topics.children.at(-1),button('all'));
 assert.equal(button('zh')['aria-pressed'],'true');
 assert.equal(nodes.localTypes.hidden,false);
 for(const [lang,label] of [['km','ផ្ទាំងផ្សាយភាសាចិន'],['zh','中文海报'],['en','Chinese posters']]){
  context.window.LodaUI.lang=lang;context.render();
  assert.equal(button('zh').textContent,label);
  assert.equal(nodes.status.textContent,'1300 results');
  assert.equal(nodes.posterSort.options.length,5);
 }
 nodes.posterSort.value='az';nodes.posterSort.onchange();
 const params=context.location.searchParams;
 assert.equal(params.get('group'),'zh');assert.equal(params.get('sort'),'az');
 assert.equal(params.get('theme'),'dark');
 nodes.results.children[0].children[0].onclick();
 assert.equal(nodes.imagePosition.textContent,'1 / 1300');
 nodes.imageNext.onclick();assert.equal(nodes.imagePosition.textContent,'2 / 1300');
 nodes.imageClose.onclick();nodes.imageViewer.onclose();
 for(const code of ['G40','G51','G55']){
  nodes.query.value=code;nodes.query.oninput();
  const item=media.find(x=>x.code===code),tile=nodes.results.children[0];
  assert.ok(item.assetVersion);
  assert.equal(tile.children[0].children[0].src,item.thumbnail+'?v='+item.assetVersion);
  assert.equal(tile.children.at(-1).children[0].href,item.url+'?v='+item.assetVersion);
  assert.match(tile.children.at(-1).children[0].download,/0_14/);
 }
 nodes.query.value='';nodes.query.oninput();
 button('E').onclick();nodes['local-jkv'].onclick();
 assert.equal(params.get('type'),'jkv');
 assert.equal(nodes.status.textContent,'228 results');
 button('zh').onclick();assert.equal(params.get('type'),'express');
 button('all').onclick();assert.equal(params.get('group'),'all');
 assert.equal(nodes.status.textContent,'3983 results');
});

test('Chinese video tab keeps its URL, translated label and download while changing languages',()=>{
 const clip={category:'Video',group:'P',artworkLang:'zh',name:'Product',code:'V01',url:'sample.mp4',file:'V01.mp4',video:true};
 const {nodes,context}=library('videos&group=zh&lang=km&sort=newest&theme=dark',[clip]);
 const btn=k=>nodes.topics.children.find(n=>n.dataset.group===k);
 for(const [lang,label] of [['km','វីដេអូភាសាចិន'],['zh','中文视频'],['en','Chinese videos']]){
  context.window.LodaUI.lang=lang;context.render();
  assert.equal(btn('zh').textContent,label);
  assert.equal(btn('zh')['aria-pressed'],'true');
  assert.equal(nodes.localTypes.hidden,true);
  assert.equal(nodes.mediaSort.value,'newest');
  assert.equal(nodes.mediaSort.options.length,5);
  assert.equal(nodes.results.children[0].children[0].src,clip.url);
  assert.equal(nodes.results.children[0].children.at(-1).children[0].download,clip.file);
 }
 const params=context.location.searchParams;
 assert.equal(btn('P'),undefined);
 context.applySnapshot({items:[{...clip,id:'extra',url:'other.mp4',code:'V02',artworkLang:'km'}]});
 btn('P').onclick();assert.equal(nodes.results.children.length,1);assert.equal(params.get('group'),'P');
 btn('zh').onclick();assert.equal(params.get('group'),'zh');assert.equal(params.get('view'),'videos');
 assert.equal(params.get('sort'),'newest');assert.equal(params.get('theme'),'dark');
 nodes.query.value='absent';nodes.query.oninput();assert.equal(nodes.empty.hidden,false);
 nodes.query.value='V01';nodes.query.oninput();assert.equal(nodes.results.children.length,1);
 context.applySnapshot({overrides:{'static:sample.mp4':{deleted:true}}});
 assert.equal(nodes.results.children.length,0);
 btn('all').onclick();assert.equal(params.get('group'),'all');assert.equal(nodes.mediaSort.options.length,6);
});

test('poster filters default to their first option and explicit All survives a reload',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&lang=km&theme=dark',media);
 const domOrder=Array.from(legacyHTML.matchAll(/<button [^>]*id="local-(\w+)"/g),m=>m[1]);
 const groups=nodes.topics.children.map(b=>b.dataset.group);
 assert.deepEqual(groups,['L','S','E','commerce','policy','zh','P','all']);
 assert.equal(nodes.topics.children.at(-1)['aria-pressed'],'true');
 assert.equal(nodes.posterSort.value,'newest');
 assert.equal(nodes.status.textContent,'3983 results');
 const pick=g=>nodes.topics.children.find(b=>b.dataset.group===g).onclick();
 for(const [group,type,count,total] of [['L','packages',200,1013],['S','deals',117,706],['E','price',81,611],['commerce','live',22,34],['zh','express',374,1300]]){
  pick(group);
  const link=library('posters&group='+group,media);
  for(const panel of [nodes,link.nodes]){
   const shown=domOrder.filter(key=>!panel['local-'+key].hidden);
   assert.deepEqual(shown,context.Collections.posterTypes(group));
   assert.equal(panel['local-'+type]['aria-pressed'],'true');
   assert.equal(panel.status.textContent,count+' results');
   assert.equal(panel['local-all-count'].textContent,String(total));
  }
  nodes['local-all'].onclick();
  assert.equal(context.location.searchParams.get('type'),'all');
  const reload=library(context.location.search,media);
  assert.equal(reload.nodes.status.textContent,total+' results');
  assert.equal(reload.nodes['local-all']['aria-pressed'],'true');
  assert.equal(reload.context.location.searchParams.get('theme'),'dark');
 }
 pick('P');
 assert.equal(nodes.localTypes.hidden,true);
 assert.equal(context.location.searchParams.has('type'),false);
 pick('all');
 assert.equal(nodes.status.textContent,'3983 results');
 assert.equal(context.location.searchParams.get('group'),'all');
 assert.equal(context.location.searchParams.has('type'),false);
 const all=library(context.location.search,media).nodes;
 assert.equal(all.status.textContent,'3983 results');
 assert.equal(all.topics.children.at(-1)['aria-pressed'],'true');
 assert.equal(all.localTypes.hidden,true);
});
test('free shipping and keyword filters retain the old URLs in all three languages',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&group=S&type=highlights',media);
 for(const [lang,deals,keywords] of [
  ['km','ដឹកជញ្ជូនឥតគិតថ្លៃ','ពាក្យគន្លឹះ'],['zh','包邮','关键词'],['en','Free shipping','Keywords']
 ]){
  context.window.LodaUI.lang=lang;context.render();
  assert.equal(nodes['local-deals-label'].textContent,deals);
  assert.equal(nodes['local-highlights-label'].textContent,keywords);
  assert.equal(nodes['local-highlights']['aria-pressed'],'true');
  assert.equal(nodes.status.textContent,'343 results');
 }
});
test('retired product and sourcing videos stay out of browsing and search without affecting tutorials',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const retired=media.filter(m=>m.deleted&&m.video);
 assert.equal(retired.length,59);
 assert.ok(retired.every(m=>m.category==='Video'&&(m.group==='P'||/^V6[0-8]$/.test(m.code))));
 const {nodes,context}=library('videos&group=all',media);
 assert.equal(nodes.status.textContent,'223 results');
 assert.equal(nodes.topics.children.some(b=>b.dataset.group==='P'),true);
 assert.equal(library('videos&group=P',media).nodes.status.textContent,'105 results');
 assert.equal(library('tutorials',media).nodes.status.textContent,'15 results');
 context.applySnapshot({overrides:{'static:media/content/V61.mp4':{deleted:false}}});
 for(const m of retired){
  assert.equal(context.Collections.select(media,'all','all',m.code).length,0,m.code);
  nodes.query.value=m.code;nodes.query.oninput();
  assert.equal(nodes.results.children.length,0,m.code);
 }
 for(const code of ['V57','V69','V72']){
  nodes.query.value=code;nodes.query.oninput();
  assert.equal(nodes.results.children.length,1,code);
 }
});

test('Local standard rates link, translated labels, paging and search isolate K31 through K71',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&group=L&type=rates&sort=az',media);
 for(const [lang,label] of [['km','តម្លៃធម្មតា'],['zh','常规报价'],['en','Standard rates']]){
  context.window.LodaUI.lang=lang;context.render();
  assert.equal(nodes['local-rates-label'].textContent,label);
  assert.equal(nodes['local-rates']['aria-pressed'],'true');
  assert.equal(nodes['local-rates-count'].textContent,'120');
  assert.equal(nodes['local-other-count'].textContent,'333');
  assert.equal(nodes['local-all-count'].textContent,'1013');
 }
 const codes=()=>nodes.results.children.map(tile=>tile.children[1].textContent.split(' ')[0]);
 const rates=Array.from({length:41},(_,i)=>'K'+(i+31)).concat(['L18','L78','N28','N29','N30','N31','N32','N33','P58','P59','P60','T83','T84','T85','T86','T87','U04','U05','U06','U07','U08','U80','U81','U82','U86','U87','U88','U89','U90','U91','W38','W39','W40','W44','W45','W46','W47','W48','W49','Z27','Z28','Z29','Z30','Z31','Z47','Z48','Z49','Z50','Z51','AB28','AB29','AB30','AB31','AB32','AB38','AB39','AB40','AB41','AB42','AB43','AB44','AB45','AB46','AB47',...'AG37 AG38 AG39 AG40 AG41 AI32 AI38 AK75 AK76 AK77 AL38 AL39 AL40 AN21 AO23'.split(' ')]).sort();
 assert.deepEqual(codes(),rates.slice(0,24));
 while(!nodes.more.hidden)nodes.more.onclick();
 assert.deepEqual(codes(),rates);
 assert.equal(nodes.more.hidden,true);
 nodes['local-other'].onclick();
 while(!nodes.more.hidden)nodes.more.onclick();
 assert.equal(codes().length,333);
 assert.ok(codes().every(c=>!rates.includes(c)));
 nodes.query.value='K71';nodes.query.oninput();
 assert.equal(nodes.empty.hidden,false);
 assert.equal(nodes['local-rates-count'].textContent,'1');
 nodes['local-rates'].onclick();
 assert.equal(context.location.searchParams.get('type'),'rates');
 assert.deepEqual(codes(),['K71']);
 nodes.query.value='K72';nodes.query.oninput();
 assert.equal(nodes['local-rates-count'].textContent,'0');
 assert.equal(nodes.empty.hidden,false);
 nodes.topics.children.find(b=>b.dataset.group==='E').onclick();
 assert.equal(nodes['local-rates'].hidden,true);
});

test('videos open on local delivery, with All last and explicit filters preserved',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('videos',media);
 const btn=k=>nodes.topics.children.find(b=>b.dataset.group===k);
 assert.deepEqual(Array.from(nodes.topics.children,b=>b.dataset.group),['L','S','zh','P','all']);
 assert.equal(btn('L')['aria-pressed'],'true');
 assert.equal(nodes.status.textContent,'56 results');
 btn('all').onclick();
 assert.equal(context.location.searchParams.get('group'),'all');
 assert.equal(library(context.location.search,media).nodes.status.textContent,'223 results');
 selectTab(nodes,'Content Poster');selectTab(nodes,'Video');
 assert.equal(btn('L')['aria-pressed'],'true');
 assert.equal(nodes.status.textContent,'56 results');
});

test('Shipping and payment guides have translated labels, distinct results and stable links',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 for(const [group,key,count,code,labels] of [
  ['policy','guide',55,'P78',['វិធានផ្ញើឥវ៉ាន់','Packing rules','寄件规范']],
  ['S','payment',126,'R48',['របៀបទូទាត់','Payment guide','付款说明']]
 ]){
  const {nodes,context}=library('posters&group='+group,media);
  nodes['local-'+key].onclick();
  assert.equal(context.location.searchParams.get('type'),key);
  assert.equal(nodes['local-'+key+'-count'].textContent,String(count));
  for(const [i,lang] of ['km','en','zh'].entries()){
   context.window.LodaUI.lang=lang;context.render();
   assert.equal(nodes['local-'+key+'-label'].textContent,labels[i]);
  }
  const restored=library(context.location.search,media).nodes;
  assert.equal(restored['local-'+key]['aria-pressed'],'true');
  restored.query.value=code;restored.query.oninput();
  assert.equal(restored.results.children.length,1);
  assert.equal(restored[group==='policy'?'local-fragile-count':'local-other-count'].textContent,'0');
 }
});

test('Facebook Cover tab uses the original poster files and keeps its own search and URL',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters',media);
 selectTab(nodes,'Facebook Cover');
 assert.equal(context.location.searchParams.get('view'),'covers');
 assert.equal(nodes.topics.hidden,true);
 assert.equal(nodes.localTypes.hidden,true);
 for(const [code,ext] of [['AF43','jpg'],['AF44','jpg'],['AF45','jpg'],['AF46','png'],['AF47','png']]){
  nodes.query.value=code.toLowerCase();nodes.query.oninput();
  assert.equal(nodes.results.children.length,1);
  nodes.results.children[0].children[0].onclick();
  assert.equal(nodes.imageDownload.href,'media/content/'+code+'.'+ext);
 }
 const reopened=library(context.location.search,media).nodes;
 assert.equal(reopened.filters.children.find(b=>b['aria-pressed']==='true').textContent,'Facebook Cover');
 assert.equal(reopened.status.textContent,media.filter(m=>m.facebookCover&&!m.deleted).length+' results');
 reopened.query.value='AA42';reopened.query.oninput();
 assert.equal(reopened.results.children.length,0);
});

test('Newest posters appear first on landing, on category links and in the viewer',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 for(const [link,code,ext='jpg'] of [[null,'AM83'],['posters&sort=bad','AM83'],['posters&group=L&type=cod','AN14'],['posters&group=L&type=packages','AN20'],['posters&group=S&type=payment','AO04']]){
  const {nodes}=library(link,media);
  assert.equal(nodes.posterSort.value,'newest');
  nodes.results.children[0].children[0].onclick();
  assert.equal(nodes.imageDownload.href,'media/content/'+code+'.'+ext);
 }
});

test('Policy opens newest first, translates filters, and keeps old E/guide links usable',()=>{
 const media=vm.runInNewContext(site('data.js')+';catalog.media');
 const {nodes,context}=library('posters&group=E&type=guide&lang=km',media);
 assert.equal(context.location.searchParams.get('group'),'policy');
 assert.equal(nodes['local-all']['aria-pressed'],'true');
 assert.equal(nodes['local-all-count'].textContent,'335');
 assert.ok(nodes.results.children[0].children[1].textContent.startsWith('AN43 '));
 for(const [key,n,code] of [['welcome',69,'L85'],['referral',60,'P76'],['fragile',38,'P77'],['restricted',115,'P79'],['guide',55,'P78']]){
  nodes['local-'+key].onclick();
  assert.equal(nodes['local-'+key+'-count'].textContent,String(n));
  assert.equal(context.location.searchParams.get('type'),key);
  const restored=library(context.location.search,media).nodes;
  restored.query.value=code;restored.query.oninput();
  assert.equal(restored.results.children.length,1);
 }
 for(const [lang,name] of [['km','គោលការណ៍'],['zh','政策'],['en','Policies']]){
  context.window.LodaUI.lang=lang;context.render();
  const btn=nodes.topics.children.find(x=>x.dataset.group==='policy');
  assert.equal(btn.textContent,name);
  btn.onclick();
  assert.equal(nodes['local-all-count'].textContent,'335');
 }
});
