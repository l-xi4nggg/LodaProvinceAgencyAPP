(async()=>{
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const el=$('#overlay'), search=$('#query');
const locale=LodaLocale, {t,title}=locale;
const langName=a=>t(labels[a.lang]);
const pluralFile=(n)=>t('{n} 个文件',n);
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if(typeof libraryFiles==='undefined'||typeof Transfers==='undefined')throw Error('Missing V2 files');
const assets=LibraryCatalog.build(catalog,window.LodaPhotoSets,PostCopy.captions(captionLibrary),libraryFiles,Collections,BranchData,contentTitleZh);
const index=new Map(assets.map(a=>[a.id,a])),get=id=>index.get(id);
const storage=Guest.store(()=>{$('#temporary').hidden=false});
const now=Date.now(),today=Guest.day(now);
const normalize=LibraryCatalog.normalize;
const byDate=a=>a.age===0?t('今天'):a.age===1?t('昨天'):a.day;
const fileKey=Guest.fileKey;
let db,toastTimer,recent,recentFrom,limit=36;
let profile=null,guestData,guestValues,guestPref,cloud,loginRequested=false,epoch=0,syncLabel='',keepTheme,keepLanguage;
function save(){
 if(profile){cloud.save(db);return}
 guestValues=LibraryState.trackGuest(db,guestValues);
 guestData=db;storage.write(db);
}
const recentLabel=()=>db.since===db.baseline?'最近 7 天':Guest.day(recentFrom)===today?'今天':'自上次访问以来';
const isRecent=a=>a.time>=recentFrom&&a.time<=now;
function refreshArrivals(){
 recentFrom=Guest.arrivalStart(db,now,assets);
 recent=assets.filter(isRecent);
}
// Anonymous counters are only connected by the existing production GA4 gate.
function metric(event,fields={}){
 if(!window.trackAssetDownload||!window.dataLayer)return;
 function tag(){window.dataLayer.push(arguments)}
 tag('event',event,{...fields,language:locale.lang});
}
const pending=a=>!complete(a)&&(a.time>=db.baseline||updated(a)||downloads(a));
const confirmed=a=>complete(a)&&a.files.every((_,i)=>db.downloads[fileKey(a,i)].confirmed);
const statusOf=a=>confirmed(a)?'已下载':downloads(a)?'已发起':'未下载';
const langFlag=a=>['km','zh','en'].includes(a.lang)?flag(a.lang):'';
const num=n=>String(n).padStart(2,'0');
const stamp=ms=>locale.lang==='km'?new Date(ms+7*3600000).toISOString().slice(0,16).replace('T',' '):new Intl.DateTimeFormat(document.documentElement.lang,{timeZone:'Asia/Phnom_Penh',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(ms);
const dateText=n=>locale.lang==='km'?new Date((today-n)*86400000).toISOString().slice(0,10):new Intl.DateTimeFormat(document.documentElement.lang,{timeZone:'UTC',year:'numeric',month:'short',day:'numeric'}).format((today-n)*86400000);
const lengthText=s=>num(Math.floor(s/60))+':'+num(Math.floor(s%60));
// Browsing categories are exclusive. File types stay stable for downloads, history and analytics.
const kinds={poster:'海报',set:'Facebook 组图',covers:'Facebook Cover',video:'视频',cartoons:'卡通视频',guide:'使用教程',copy:'文案',branch:'网点头像'};
const kindOf=a=>a.facebookCover?'covers':a.cartoon?'cartoons':a.type;
const shortKinds={...kinds,set:'组图',covers:'封面',cartoons:'卡通'};
const libraryPages=['grid','poster','set','covers','newyear','video','cartoons','guide','copy','branch'];
const views={latest:'最新素材',grid:'全部素材',...kinds,newyear:'新年海报',heart:'我的收藏',history:'下载记录',posted:'已发布'};
const sizeText=b=>b<1048576?Math.max(1,Math.round(b/1024))+' KB':(b/1048576).toFixed(1)+' MB';
function notify(msg){
 const t=$('#toast');clearTimeout(toastTimer);
 (el.open?el:document.body).append(t);
 t.textContent=msg;t.classList.add('show');toastTimer=setTimeout(()=>t.classList.remove('show'),3000);
}
function moveToast(){
 if(el.contains($('#toast'))){$('#toast').classList.remove('show');document.body.append($('#toast'))}
}
const saved=(a,i)=>Guest.saved(db,a,i);
const downloads=a=>a.files.filter((_,i)=>saved(a,i)).length;
const complete=a=>downloads(a)===a.files.length;
const updated=a=>Guest.updated(db,a);
const active=(v)=>v?' active':'';
const favorite=a=>db.favorite.includes(a.id);
const published=a=>db.published.includes(a.id);
const latestDownload=a=>Math.max(...a.files.map((_,i)=>db.downloads[fileKey(a,i)]?.time||0));
const byLanguage={
 poster:{km:'柬文海报',zh:'中文海报',language:'海报语言',swap:'同款切换'},
 set:{km:'柬文组图',zh:'中文组图',language:'组图语言',swap:'同款组图'},
 video:{km:'柬文视频',zh:'中文视频',language:'视频语言',swap:'同款视频'}
};
byLanguage.newyear=byLanguage.poster;
byLanguage.cartoons=byLanguage.video;
const localized=type=>Object.hasOwn(byLanguage,type);
const choicesFor=type=>[['km',byLanguage[type].km],['zh',byLanguage[type].zh],['','全部语言']];
let page='latest';
const filters=()=>({type:'',business:'',language:localized(page)?'km':'',topic:'',period:'',format:'',paired:'',ext:'',ratio:'',date:'',state:'',fav:'',posted:'',inbox:''});
let tab='all',filter=filters(),sort='new',multi=false,selected=new Set(),visible=[],detail=null,mode='',draft={},bulk=null,transfer=null;
const mediaLabel=a=>t(a.type==='set'?'组图':kinds[kindOf(a)]);
const shortID=a=>a.station||a.id;
const statusCount=a=>a.type==='set'?t('{n} 张',a.files.length):a.type==='poster'&&a.files.length>1?t('{n} 款',a.files.length):'';
function sideItem(p){
 const n=p==='latest'?recent.length:p==='heart'?db.favorite.filter(get).length:p==='history'?assets.filter(a=>downloads(a)||updated(a)).length:p==='posted'?db.published.filter(get).length:'';
 return `<button data-go="${p}" class="side-item${active(page===p)}" ${page===p?'aria-current="page"':''}>${icon(p)}${t(views[p])}${n!==''?`<span>${n}</span>`:''}</button>`;
}
function side(){
 $('#side').innerHTML=`<div class="side-inner"><div class="nav-cap">${t('浏览素材')}</div>${['latest',...libraryPages].map(sideItem).join('')}
 <hr><div class="nav-cap">${t('个人空间')}</div>${['heart','history','posted'].map(sideItem).join('')}</div>
 <div class="side-foot">${links()}</div>`;
 $('#shortcuts').innerHTML=links();
 const nav=[['latest','最新'],['grid','素材库'],['heart','收藏夹'],['history','下载区'],['account','我的']];
 $('#bottom').innerHTML=nav.map(([p,label])=>`<button data-go="${p}" class="${active(p===page||(p==='grid'&&libraryPages.includes(page))||(p==='account'&&page==='posted'))}">${icon(p,23)}${t(label)}</button>`).join('');
 $('.bell').classList.toggle('unread',assets.some(a=>(a.time>=db.baseline||updated(a))&&db.seen[a.id]!==a.version));
}
function hero(){
 const show=page==='latest'&&!search.value.trim();
 const h=$('#hero');h.hidden=!show;
 if(!show){h.innerHTML='';return}
 const n=recent.filter(a=>!complete(a)).length;
 const backlog=n?0:assets.filter(pending).length;
 h.innerHTML=`<div class="art"></div>
 <div class="story"><div class="overline"><span></span>${t(recentLabel())}</div>
 <h1>${t('新增 {n} 份素材',`<b>${recent.length}</b>`)}</h1>
 <div class="mix">${Object.keys(kinds).filter(k=>['poster','set','video','copy'].includes(k)||recent.some(a=>kindOf(a)===k)).map(k=>`<button data-kind="${k}">${t(shortKinds[k])} ${recent.filter(a=>kindOf(a)===k).length}</button>`).join('<i></i>')}</div>
 <button class="primary hero-action" data-do="${n?'unseen':backlog?'pending':'unseen'}">${n||backlog?t('查看未下载的 {n} 份',n||backlog):t('查看本次下载记录')} ${icon('arrow',17)}</button></div>`;
}
function source(){
 switch(page){
  case 'latest':return assets;
  case 'heart':return assets.filter(favorite);
  case 'history':return assets.filter(a=>downloads(a)||updated(a));
  case 'posted':return assets.filter(published);
  case 'grid':return assets;
  case 'newyear':return assets.filter(a=>a.newYear);
  default:return assets.filter(a=>kindOf(a)===page);
 }
}
const groups=[['本土','网购',LibraryCatalog.services['loda-family'],'快递','直播与电商','直播','电商','政策',LibraryCatalog.services.branches,'产品','网点','文案','其它'],[...new Set([...Object.values(LibraryCatalog.topics),'一般快递'])]];
const textFor=a=>[a.id,a.alias,a.title,a.en,a.km,PostCopy.clean(a.copy),...a.search,...a.files.map(f=>f.name),
  ...['zh','km','en'].flatMap(lang=>[...a.groups,...a.subs,kinds[kindOf(a)],labels[a.lang]].map(k=>t(k,null,lang)))].map(normalize).join(' ');
let words=[],exactPoster;
function matches(a,f=filter){
 return (!f.type||kindOf(a)===f.type)&&(!f.paired||pair(a))&&(!f.business||a.groups.includes(f.business))&&
   (!f.language||a.lang===f.language)&&(!f.topic||a.subs.includes(f.topic))&&(!f.period||a.age<Number(f.period))&&
   (!f.format||a.type==='set'&&String(a.files.length)===f.format)&&(!f.ext||a.files.some(x=>x.ext===f.ext))&&
   (!f.ratio||a.ratio===f.ratio||a.files.some(x=>x.ratio===f.ratio))&&(!f.date||a.day===f.date)&&
   (!f.state||inTab(a,f.state))&&(!f.fav||favorite(a))&&(!f.posted||published(a))&&
   (!f.inbox||(f.inbox==='recent'?isRecent(a):pending(a)))&&
   (exactPoster?a===exactPoster:words.every(word=>a.hay.includes(word)));
}
function inTab(a,v){
 return v==='all'||(v==='left'&&!complete(a))||(v==='done'&&complete(a)&&!confirmed(a))||(v==='verified'&&confirmed(a))||(v==='update'&&updated(a))||
   (v==='partial'&&downloads(a)>0&&!complete(a))||(v==='fav'&&favorite(a));
}
const posterGroups=['本土','网购','快递','政策',LibraryCatalog.services.branches,'直播与电商','产品'];
const businessOf=a=>a.groups;
// An identifier may describe the same campaign across formats. Never switch types.
const pairKey=a=>kindOf(a)+'/'+a.family;
const editions=new Map();
for(const a of assets){
 if(!localized(a.type)||!a.family)continue;
 const set=editions.get(pairKey(a))||{};
 set[a.lang]=a;
 editions.set(pairKey(a),set);
}
function pair(a){
 const set=editions.get(pairKey(a));
 return set?.km&&set.zh?[set.km,set.zh]:null;
}
function mediaScope(f,seq=source()){
 return seq.filter(a=>(!f.language||a.lang===f.language)&&(!f.paired||pair(a)));
}
const {services,topics,seasons}=LibraryCatalog;
const familyView=f=>page==='cartoons'&&f.business===services['loda-family'];
const branchPosters=f=>page==='poster'&&f.business===services.branches;
const defaultTopic=f=>familyView(f)?seasons.season2:branchPosters(f)?topics.network:'';
const facetOptions=(key,values,all,f)=>key==='topic'&&defaultTopic(f)?[...values,all]:[all,...values];
function mediaFacets(f){
 const pool=mediaScope(f);
 const businesses=(page==='poster'?posterGroups:groups[0]).filter(v=>pool.some(a=>a.groups.includes(v)));
 const rows=pool.filter(a=>!f.business||a.groups.includes(f.business));
 const options=familyView(f)?Object.values(seasons):groups[1];
 const topics=options.filter(v=>rows.some(a=>a.subs.includes(v)));
 return {pool,businesses,rows,topics};
}
function reconcile(f){
 if(!localized(page))return;
 const {businesses,topics}=mediaFacets(f);
 if(f.business&&!businesses.includes(f.business)){f.business='';f.topic=''}
 if(!topics.includes(f.topic))f.topic='';
 if(f.format&&!mediaScope(f).some(a=>String(a.files.length)===f.format))f.format='';
}
function artworkBar(seq){
 const languages=choicesFor(page).map(([code,label])=>{
   const count=mediaScope({...filter,language:code},seq).length;
   if(!count&&code&&code!==filter.language)return '';
   return `<button data-art="${code}" aria-pressed="${filter.language===code}" class="${active(filter.language===code)}">${code?flag(code):''}<span class="art-name">${t(label)}</span><span class="art-short">${t(code?labels[code]:'全部')}</span><small>${count}</small></button>`;
 }).join('');
 const {pool,businesses,rows,topics}=mediaFacets(filter);
 const choices=(key,values,items,valueOf)=>facetOptions(key,values,'',filter).map(v=>{
   const n=v?items.filter(a=>valueOf(a).includes(v)).length:items.length;
   return `<button data-${key}="${v}" aria-pressed="${filter[key]===v}" class="chip${active(filter[key]===v)}">${t(v||'全部')}<small>${n}</small></button>`;
 }).join('');
 return `<div class="artwork-bar" role="group" aria-label="${t(byLanguage[page].language)}">${languages}</div>
 <div class="chips top-chips businesses${page==='video'||page==='poster'?' wrap-chips':''}" role="group" aria-label="${t('业务分类')}">${choices('business',businesses,pool,businessOf)}</div>`+
 ((filter.business||filter.topic)&&topics.length?`<div class="chips top-chips topics${branchPosters(filter)||familyView(filter)?' wrap-chips':''}" role="group" aria-label="${t('主题')}">${choices('topic',topics,rows,a=>a.subs)}</div>`:'');
}
function editionButtons(a){
 const options=pair(a);
 if(!options)return '';
 return `<div class="editions" role="group" aria-label="${t(byLanguage[a.type].swap)}">
  <strong>${t(byLanguage[a.type].swap)}</strong>
  <div>${options.map(x=>`<button data-edition="${x.id}" aria-pressed="${a===x}" class="${active(a===x)}">${flag(x.lang)}
    <span>${langName(x)}<small class="${complete(x)?'success':''}">${complete(x)?icon('done',13):''}${t(statusOf(x))+(x.type==='set'?' '+downloads(x)+'/'+x.files.length:'')}</small></span>${a===x?icon('check',16):''}</button>`).join('')}</div>
  <p>${t(a.type==='set'?'按张记录':'分开记录')}</p></div>`;
}
function editionDownload(a,mark){
 if(a.lang==='km')return mark?'重新下载柬文版':'下载柬文版';
 return mark?'重新下载中文版':'下载中文版';
}
function chooseFacet(k,v){
 filter[k]=v;
 metric('library_filter',{asset_type:page,filter_kind:k});
 if(k==='business')filter.topic=defaultTopic(filter);
 reconcile(filter);
 render();
}
const routes={posters:'poster',videos:'video',profiles:'branch',tutorials:'guide',captions:'copy',all:'grid',facebook:'set'};
const lookup=(map,v)=>Object.hasOwn(map,v)?map[v]:'';
const keyOf=(map,v)=>Object.keys(map).find(k=>map[k]===v);
const params=new URL(location.href).searchParams;
let theme=params.get('theme');
try{theme=theme||localStorage.getItem('loda:theme')}catch{}
function setTheme(v,persist=true){
 theme=v==='dark'?'dark':'light';
 document.documentElement.dataset.theme=theme;
 if(persist)try{localStorage.setItem('loda:theme',theme)}catch{}
}
function restoreMedia(){
 const q=params,view=q.get('view'),fb=q.get('fb')==='sets'&&(!view||view==='posters');
 const order=q.get(fb?'fbSort':'sort');
 const legacySort=!q.has('group')&&['default','asc','desc','name','km','zh','newest','oldest'].includes(order);
 page=fb?'set':lookup(routes,view)||(Object.hasOwn(views,view)?view:legacySort?'branch':q.has('group')||q.has('type')?'poster':'latest');
 const linked=get(q.get('asset'));
 if(page==='poster'&&linked?.facebookCover)page='covers';
 if(page==='video'&&(q.get('group')==='loda-family'||linked?.cartoon))page='cartoons';
 clear();
 let g=q.get(fb?'fbService':'group'),k=q.get(fb?'fbTopic':'type');
 if(page==='cartoons'&&(!g||linked?.cartoon&&['L','S'].includes(g)))g='loda-family';
 const art=q.get(fb?'fbLang':'art');
 if(page==='set'&&['3','4'].includes(q.get('layout')))filter.format=q.get('layout');
 if(page==='poster'){
   if(g==='D'){g='S';k='deals'}
   if(g==='L'&&k==='notices')k='other';
   if(g==='E'&&k==='guide'){g='policy';k='all'}
   if(g==='S'&&k==='live')g='commerce';
   if(['S','E'].includes(g)&&k==='zh'){k=g==='S'?'shopping':'express';g='zh'}
   if(!g&&k)g='L';
   if(!art&&g&&!k)k=Collections.posterTypes(g)[0];
 }
 if(page==='video'&&!art&&!g)g='L';
 if(g==='zh'){
   filter.language='zh';
   filter.business=lookup(services,k)||(['air','jkv'].includes(k)?'快递':'');
   if(k==='live')filter.business='直播与电商';
   filter.topic=lookup(topics,k)|| (k==='express'?'一般快递':'');
 }else{
   filter.business=lookup(services,g);
   filter.topic=lookup(topics,k);
   if(art==='all'||(!art&&g==='all'&&!fb))filter.language='';
   else if(['km','zh','en','und'].includes(art))filter.language=art;
 }
 if(groups[0].includes(q.get('business')))filter.business=q.get('business');
 if(groups[1].includes(q.get('topic')))filter.topic=q.get('topic');
 if(q.get('topic')==='日韩越')filter.topic=topics.jkv;
 // Previously shared local poster links used group=L&type=branches.
 if(!fb&&(k==='branches'||q.get('topic')==='网点')){
   filter.business=services.branches;
   filter.topic='';
 }
 if(page==='poster'&&(branchPosters(filter)||filter.business===services.L)){
   if(linked?.type==='poster'&&linked.group!==filter.business&&[services.L,services.branches].includes(linked.group)){
     filter.business=linked.group;
     filter.topic=linked.sub||'';
   }else if(branchPosters(filter)&&!filter.topic&&k!=='all'&&!q.get('q')){
     filter.topic=linked?.group===services.branches?linked.sub:defaultTopic(filter);
   }
 }
 if(familyView(filter)){
   // Old episode links and searches predate the season selector.
   const season=linked?.groups.includes(filter.business)?linked.sub:'';
   filter.topic=k==='all'?'':lookup(seasons,k)||season||(q.get('q')?'':defaultTopic(filter));
 }
 const legacy=lookup({az:'code',newest:'new',oldest:'old'},order);
 sort=legacy||lookup(sortNames,order)&&order||'new';
 if(Object.hasOwn(tabNames,q.get('tab')))tab=q.get('tab');
 if(q.get('paired')==='1'&&editions.size)filter.paired='1';
 search.value=q.get('q')||'';
}
function mediaURL(){
 const url=new URL(location.href),q=url.searchParams;
 const put=(k,v)=>v?q.set(k,v):q.delete(k);
 const fb=page==='set',kind=keyOf(routes,page);
 const group=keyOf(services,filter.business);
 const sub=familyView(filter)?keyOf(seasons,filter.topic)||'all':keyOf(topics,filter.topic)||(branchPosters(filter)?'all':'');
 const order=lookup({new:'',old:'oldest',code:'az'},sort)|| (sort==='new'?'':sort);
 put('view',fb?'posters':kind||(page==='latest'&&sort==='new'?'':page));
 put('group',!fb&&(group||['video','cartoons'].includes(page)&&'all'));put('type',!fb&&sub);
 put('fb',fb&&'sets');put('fbService',fb&&keyOf(Object.fromEntries(Object.entries(services).filter(([k])=>k.length>1)),filter.business));
 put('fbTopic',fb&&(sub==='packages'?'plans':sub));put('fbLang',fb&&(filter.language||'all'));
 put('layout',filter.format);put('fbSort',fb&&order);put('sort',!fb&&order);
 put('art',!fb&&(localized(page)?filter.language||'all':filter.language));
 put('business',!group&&filter.business);put('topic',!sub&&filter.topic);
 put('paired',filter.paired);put('lang',locale.lang);put('theme',theme);
 put('tab',tab!=='all'&&tab);q.delete('q');q.delete('welcome');put('asset',detail?.id);put('image',detail?.index?detail.index+1:'');
 return url;
}
function syncMedia(){
 const url=mediaURL();
 if(url.href!==location.href)history.replaceState(null,'',url);
}
function links(){
 const suffix='lang='+locale.lang+'&theme='+theme;
 return [['map/?'+suffix,'网点查询','pin'],['?view=shared&'+suffix,'共享素材','layers'],['freight/?'+suffix,'运费估算','branch']].map(([url,key,i])=>`<a href="${safe(url)}">${icon(i,16)}${t(key)}</a>`).join('');
}
function pill(key,val,text,current){
 return `<button data-${key}="${val}" aria-pressed="${val===current}" class="chip${active(val===current)}">${safe(t(text))}</button>`;
}
function titleBar(){
 const q=search.value.trim();
 const languageTabs=localized(page);
 const older=[...$('#topline').querySelectorAll('.top-chips')].map(node=>node.scrollLeft);
 const pairs=languageTabs&&source().some(pair)?`<button data-do="paired" aria-pressed="${!!filter.paired}" class="paired-filter${active(filter.paired)}">${icon(filter.paired?'check':'globe',16)}${t('双语同款')}</button>`:'';
 const p=page==='latest'&&q?'搜索全部素材':views[page];
 const seq=source();
 const btns=libraryPages.includes(page)?libraryPages.map(k=>pill('go',k,k==='set'?'组图':views[k],page)).join(''):'';
 const cats=seq.map(a=>a.group);
 const picker=kinds[page]&&!['branch','guide'].includes(page)?
 [pill('business','','全部',filter.business),...groups[0].filter(c=>cats.includes(c)).map(c=>pill('business',c,c,filter.business))].join(''):'';
 $('#topline').innerHTML=(page!=='latest'||q?`<div class="page-title"><h1>${t(p)}</h1>${pairs}${page==='history'?'<span>'+t(profile?'账号下载记录':'记录本机发起的下载，可手动修正')+'</span>':''}</div>`:'')+
 (btns?`<div class="chips top-chips${page==='grid'?'':' on-small'}">${btns}</div>`:'')+
 (languageTabs?artworkBar(seq):picker?`<div class="chips top-chips">${picker}</div>`:'')+
 (page==='branch'&&get(db.pin)?`<button class="pinned" data-id="${db.pin}" data-do="open">${icon('pin',16)} ${t('我的网点')} · ${safe(title(get(db.pin)))} ${icon('right',16)}</button>`:'');
 if(languageTabs||page==='covers')$$('#topline .top-chips').forEach((node,i)=>{
   node.scrollLeft=older[i]||0;
   const chosen=node.querySelector('.active');
   if(!chosen)return;
   const l=chosen.getBoundingClientRect(),box=node.getBoundingClientRect();
   if(l.left<box.left||l.right>box.right)node.scrollLeft+=l.left-box.left-(box.width-l.width)/2;
 });
}
function avatar(){
 const src=profile?.photo;
 return /^https:\/\/(?:[a-z0-9-]+\.)*googleusercontent\.com\//i.test(src)?src:'v2/guest.svg';
}
function userCard(){
 const label=profile?safe(profile.name):t('游客');
 return `<div class="user"><img src="${safe(avatar())}" referrerpolicy="no-referrer" alt=""><div><strong>${label}</strong>
 <p role="status" data-sync>${t(profile?syncLabel:'仅保存在此浏览器')}</p></div></div>`;
}
const tabNames={all:'全部',left:'未下载',partial:'部分下载',done:'已发起',verified:'已下载',update:'有更新',fav:'已收藏'};
const sortNames={new:'最新优先',old:'最早优先',code:'编号 A–Z',za:'编号 Z–A',title:'标题 A–Z',asc:'网点编码升序',desc:'网点编码降序',name:'名称 A–Z',km:'柬文优先',zh:'中文优先'};
const labels={...kinds,km:'柬文',zh:'中文',en:'英文',und:'未标语言',recent:'本次新增',pending:'待处理',fav:'已收藏',posted:'已发布',...tabNames,1:'今天',3:'近 3 天',7:'最近 7 天'};
function controls(base){
 const f=Object.entries(filter).filter(([k,v])=>v&&(!localized(page)||!['language','paired'].includes(k)));
 $('#controls').innerHTML=`<div class="bar">
  <div class="status-tabs">${Object.keys(tabNames).filter(x=>(x!=='fav'||page!=='heart')&&(!['partial','verified'].includes(x)||base.some(a=>inTab(a,x)))).map(x=>`<button data-tab="${x}" aria-pressed="${tab===x}" class="${active(x===tab)}" ${x==='fav'&&localized(page)?`aria-label="${t('已收藏')}" title="${t('已收藏')}"`:''}>${x==='fav'&&localized(page)?icon('heart',17):''}<span>${t(x==='update'&&localized(page)?'有新版':tabNames[x])}</span><small>${base.filter(a=>inTab(a,x)).length}</small></button>`).join('')}</div>
  <div class="actions">
   <button data-do="sort" class="secondary sort" title="${t('排序')}" aria-label="${t('排序')}">${icon('sort',16)}<span>${t(sortNames[sort])}</span></button>
   <button data-do="filter" class="secondary${active(f.length)}">${icon('filter',17)}${t('筛选')}${f.length?' ('+f.length+')':''}</button>
   <button data-do="multi" class="primary">${icon(multi?'close':'download',17)}<span class="full-label">${t(multi?'取消选择':'批量下载')}</span><span class="mini-label">${t(multi?'取消选择':'批量')}</span></button>
  </div></div>`+
 (f.length||sort!=='new'?`<div class="applied">${f.map(([k,v])=>`<button data-remove="${k}">${k==='format'&&Number(v)?t('{n} 张',v):safe(t(lookup(labels,v)||v))} ${icon('close',13)}</button>`).join('')}${sort!=='new'?`<button data-do="unsort">${t(sortNames[sort])} ${icon('close',13)}</button>`:''}<button data-do="clear">${t('清除全部')}</button></div>`:'');
}
function itemStatus(a){
 if(updated(a))return '<span class="changed">'+icon('refresh',13) +t('有新版')+'</span>';
 if(complete(a))return '<span class="success">'+icon('done',14) +t(statusOf(a))+'</span>';
 if(downloads(a))return `<span class="partial">${t('已发起')} ${downloads(a)}/${a.files.length}</span>`;
 return '<span>'+t('未下载')+'</span>';
}
function card(a){
 const coverTitle=title(a);
 const check=selected.has(a.id);
 const cover=a.type==='copy'?`<div class="copy-preview"><b>“</b><h3>${safe(title(a))}</h3><p>${safe(a.copy)}</p></div>`:`<img loading="lazy" alt="${safe(coverTitle)}" src="${a.thumb}">`;
 const bilingual=pair(a)?`<span class="overlay-info pair-badge">${icon('globe',13)} ${t('有同款')}</span>`:'';
 const typeTag=a.duration?`<span class="overlay-info">${icon('play',12)} ${lengthText(a.duration)}</span><span class="play">${icon('play',26)}</span>`:statusCount(a)?`<span class="overlay-info">${icon('layers',15)} ${statusCount(a)}</span>`:'';
 const main=a.type==='copy'?'clip':a.files.length>1?'open':'quick';
 const tip=t(a.type==='set'?'组图选择':pair(a)?editionDownload(a,complete(a)):main==='clip'?'复制文案':main==='open'?'选择图片':complete(a)?'重新下载':'下载');
 const record=a.type==='guide'&&db.played[a.id]?(db.played[a.id]==='end'?t('已看完'):t('续播')+' '+lengthText(db.played[a.id])):page==='history'&&latestDownload(a)?stamp(latestDownload(a)):db.copied[a.id]===a.version&&a.type==='copy'?t('已复制'):mediaLabel(a);
 const type=a.type==='video'||a.type==='guide';
 const post=!multi&&a.type!=='copy'&&a.postText?`<button class="post-link" data-do="post" title="${t('查看并复制文案')}" aria-label="${t('查看并复制文案')} · ${safe(coverTitle)}">${icon('copy',14)}${t('查看文案')}</button>`:'';
 const badge=updated(a)?t('已更新'):published(a)?t('已发布'):a.age===0&&!downloads(a)?t('新上'):'';
 return `<article class="card ${a.type}${check?' selected':''}" data-id="${safe(a.id)}">
  <div class="photo">
   <button class="cover" data-do="${multi?'select':'open'}" aria-label="${multi?t('选择'):t('预览')} ${safe(coverTitle)}">${cover}${typeTag}${bilingual}</button>
   ${post}
   ${multi?`<button class="pick" data-do="select" aria-label="${t('勾选')}" aria-pressed="${check}">${check?icon('check',17):''}</button>`:`${badge?`<span class="flag ${updated(a)?'blue':published(a)?'green':''}">${badge}</span>`:''}<button class="like${active(favorite(a))}" data-do="like" aria-pressed="${favorite(a)}" aria-label="${favorite(a)?t('取消收藏'):t('收藏')}">${icon('heart',18)}</button>`}
  </div>
  <div class="caption"><button class="subject" data-do="${multi?'select':'open'}">
    <strong title="${safe(coverTitle)}">${safe(coverTitle)}</strong>
    <time class="asset-date" datetime="${a.day}" title="${t('上线日期')}" aria-label="${t('上线日期')} ${a.day}">${icon('calendar',13)}${a.day}</time>
    <span class="meta">${localized(a.type)?langFlag(a):''}${safe(shortID(a))}${(pair(a)||a.type==='set')&&page!=='history'?'':`<em>·</em>${record}`}</span>
   </button>
   ${multi?'':`<button class="quick${complete(a)?' ready':''}" aria-label="${tip} ${shortID(a)}" title="${tip}" data-do="${main}">${icon(main==='clip'?'duplicate':'download',18)}</button>`}
  </div>
  <div class="footnote"><span>${safe(t(a.group===services.branches?a.sub:a.group))} · ${type?t(a.ratio):langName(a)}</span>${itemStatus(a)}</div>
 </article>`;
}
const collator=new Intl.Collator('en',{numeric:true});
const isArtwork=a=>a.type==='poster'||a.type==='set';
const imageOrder=a=>a.type==='poster'?0:a.type==='set'?1:2;
const browseByDay=()=>sort==='new'&&(page==='latest'||page==='grid')&&!search.value.trim();
function order(a,b){
 if(page==='guide'&&sort==='new')return Number(b.id==='V85')-Number(a.id==='V85')||b.time-a.time;
 if(page==='branch'&&sort==='new'&&(a.id===db.pin||b.id===db.pin))return Number(b.id===db.pin)-Number(a.id===db.pin);
 if(sort==='code'||sort==='za')return (sort==='za'?-1:1)*collator.compare(a.id,b.id);
 if(sort==='asc'||sort==='desc')return (sort==='asc'?1:-1)*collator.compare(a.station,b.station);
 if(sort==='title'||sort==='name')return collator.compare(title(a),title(b));
 if(sort==='old')return a.time-b.time;
 if(sort==='km'||sort==='zh')return Number(b.lang===sort)-Number(a.lang===sort)||b.time-a.time;
 if(page==='history')return latestDownload(b)-latestDownload(a);
 if(page==='heart'){
   const added=a=>db.edits?.['favorite:'+a.id]?.[0]||0;
   return added(b)-added(a)||b.time-a.time;
 }
 // In Latest and All, prefer images only within the same Cambodian calendar day.
 if(browseByDay())return a.age-b.age||imageOrder(a)-imageOrder(b)||b.time-a.time;
 return b.time-a.time;
}
// A date may occur twice in Latest. Keep each section's count and selection separate.
const sectionKey=a=>(isArtwork(a)?'art-':'other-')+a.day;
function resultSections(items){
 if(page!=='latest'||!browseByDay())return new Map([['all',items]]);
 const sections=new Map();
 for(const a of items){
   const key=sectionKey(a);
   if(!sections.has(key))sections.set(key,[]);
   sections.get(key).push(a);
 }
 return sections;
}
function sectionTitle(list){
 const first=list[0];
 const label=isArtwork(first)?'图片':list.every(a=>a.type===first.type)?kinds[first.type]:'其他素材';
 return byDate(first)+' · '+t(label);
}
let sections=new Map();
function more(){
 const slot=$('#more');
 slot.hidden=limit>=visible.length;
 slot.innerHTML=button('more','加载更多');
}
function extend(){
 if(limit>=visible.length)return;
 const start=limit;limit+=36;
 results(start);
}
function results(start=0){
 more();
 const box=$('#results');
 if(!visible.length){
   const empty=page==='heart'?t('还没有收藏，点击图片上的爱心即可保存。'):page==='posted'?t('在素材详情里可标记已发布。'):t('试试其他关键词或调整筛选条件。');
   box.innerHTML=`<div class="empty">${icon('search',34)}<h2>${t('没有符合条件的素材')}</h2><p>${empty}</p><button class="secondary" data-do="empty">${page==='heart'||page==='posted'?t('浏览素材'):t('重置筛选')}</button></div>`;return;
 }
 // Append only the new slice, even when it crosses a date or artwork boundary.
 if(!start)box.replaceChildren();
 let offset=0;
 for(const [k,list] of sections){
   if(offset>=limit)break;
   const from=Math.max(0,start-offset),end=Math.min(list.length,limit-offset);
   if(from===0)box.insertAdjacentHTML('beforeend',`<div class="section-row"><h2>${k==='all'?t('共 {n} 份素材',list.length):sectionTitle(list)}</h2>
   ${k!=='all'?`<span class="total">${t('{n} 份',list.length)}</span>`:''}
   ${!offset?$('#controls .actions').outerHTML:''}<button data-range="${k}">${multi?icon('select',15)+(list.every(a=>selected.has(a.id))?t('取消全选'):t('全选')):icon('select',16)+t('选择')}</button></div><div class="cards"></div>`);
   if(from<end)box.lastElementChild.insertAdjacentHTML('beforeend',list.slice(from,end).map(card).join(''));
   offset+=list.length;
 }
}
let lastFilter;
function render(){
 words=search.value.trim().split(/\s+/).map(normalize).filter(Boolean);
 // A01 is a different poster from AA01. Keep partial and keyword searches broad.
 const candidate=words.length===1&&/^[a-z]{1,2}\d{2}$/.test(words[0])&&get(words[0].toUpperCase());
 exactPoster=candidate?.type==='poster'?candidate:null;
 const signature=JSON.stringify([page,tab,sort,words,filter]);
 if(signature!==lastFilter)limit=36;
 lastFilter=signature;
 side();hero();titleBar();
 $('#results').classList.toggle('facebook-sets',page==='set');
 $('#results').classList.toggle('facebook-covers',page==='covers');
 const base=source().filter(a=>matches(a));visible=base.filter(a=>inTab(a,tab)).sort(order);
 sections=resultSections(visible);
 controls(base);results();showMulti();syncMedia();
}
function showMulti(){
 const row=$('#multi');row.hidden=!multi;document.body.classList.toggle('picking',multi);
 if(!multi){row.innerHTML='';return}
 const all=visible.length&&visible.every(a=>selected.has(a.id));
 row.innerHTML=`<button data-do="all">${icon('select',18)}${all?t('取消全选'):t('全选当前')}</button><span>${t('已选 {n} 份','<b>'+selected.size+'</b>')}</span><button class="primary" data-do="confirm" ${selected.size?'':'disabled'}>${icon('download',17)} ${t('下载所选')}</button><button data-do="multi" aria-label="${t('取消选择')}">${icon('close',19)}</button>`;
}
function top(){window.scrollTo(0,0)}
function clear(keepCatalog=false){
 // Changing identity should leave public categories in place. Do not carry
 // private filters, typed searches or batch selections to the next user.
 const next=filters();
 if(keepCatalog){
   for(const key of ['type','business','language','topic','period','format','paired','ext','ratio','date'])next[key]=filter[key];
 }else sort='new';
 filter=next;tab='all';multi=false;selected.clear();
}
function navigate(p){
 if(p==='account'){account();return}
 close();page=p;clear();
 if(page==='cartoons'){filter.business=services['loda-family'];filter.topic=defaultTopic(filter)}
 search.value='';render();top();
 if(p==='heart'&&profile)cloud.refreshFavorites();
}


function button(action,label,symbol='',cls='secondary',attrs=''){
 return `<button class="${cls}" data-do="${action}" ${attrs}>${symbol?icon(symbol,17):''}${t(label)}</button>`;
}
function stopVideo(){
 const v=el.querySelector('video');
 if(v&&v.currentTime>0&&detail){db.played[detail.id]=v.ended?'end':v.currentTime;save()}
}
function close(){
 const wasGuide=detail&&get(detail.id)?.type==='guide';stopVideo();moveToast();if(wasGuide)render();
 if(transfer){transfer.abort();transfer=null}
 if(el.open)el.close();
 mode='';detail=null;syncMedia();el.innerHTML='';document.body.classList.remove('locked');
}
function dialog(type,title,body,footer=''){
 showPanel(type,`<h2 id="dialogTitle">${t(title)}</h2>`,body,footer);
}
function showPanel(type,head,body,footer){
 moveToast();
 mode=type;el.className=type;
 el.innerHTML=`<div class="dlg-head">${head}<button class="round" data-do="close" aria-label="${t('关闭')}">${icon('close')}</button></div>
 <div class="dlg-body">${body}</div>${footer?`<div class="dlg-foot">${footer}</div>`:''}`;
 if(!el.open)el.showModal();
 document.body.classList.add('locked');el.scrollTop=0;
}
// Available on demand from My Space. Never interrupt library navigation.
function welcome(){
 const languages=Object.entries(locale.languages).map(([code,label])=>
   `<button data-lang="${code}" lang="${code}" aria-pressed="${code===locale.lang}">${flag(code)}${label}</button>`
 ).join('');
 const tips=[['search','查找素材','欢迎搜索'],['download','批量下载','欢迎下载'],['posted','标记已发布','欢迎发布']];
 const tools=`<div class="welcome-languages" role="group" aria-label="${t('切换语言')}">${languages}</div>`;
 showPanel('welcome',tools,`
  <div class="welcome-banner">
   <span>${t('欢迎使用')}</span>
   <h2 id="dialogTitle" lang="en">LODA Province Agency App V2</h2>
   <p>${t('欢迎游客')}</p>
  </div>
  <ul class="welcome-tips">${tips.map(([name,label,copy])=>`
    <li><span>${icon(name,20)}</span><div><h3>${t(label)}</h3><p>${t(copy)}</p></div></li>`).join('')}
  </ul>
  <section class="welcome-sync">
   <h3>${icon('refresh',17)}${t('为什么需要登录？')}</h3><p>${t('欢迎同步')}</p>
  </section>`,
  button('learn','使用指南','guide')+button('close','开始使用','right','primary'));
}
function account(){
 const usage=profile&&cloud?.usage;
 const actions=profile?`<div class="account-actions">${button('sync','立即同步','refresh') }
   ${button('ask-merge','合并本机记录','','secondary',hasGuestData()?'':'disabled')}</div>`:
   cloud?`<div class="sign-in">${button('connect','使用 Google 登录','','primary')}<p>${t('登录说明')}</p></div>`:'';
 dialog('regular','我的空间',userCard()+actions+
 (usage?`<label class="switchline"><span>${t('参与活跃统计')}</span><input id="share-activity" type="checkbox" ${usage.enabled()?'checked':''}></label><p class="hint">${t('活跃统计说明')}</p>`:'')+
 `${['heart','history','posted','branch','guide'].map(p=>`<button class="menu-row" data-go="${p}">${icon(p)}${t(views[p])}${icon('right',16)}</button>`).join('')}
 <button class="menu-row" data-do="welcome">${icon('info')}${t('V2 功能介绍')}${icon('right',16)}</button>
 <button class="menu-row" data-do="learn">${icon('guide')}${t('使用指南')}${icon('right',16)}</button>
 <div class="hint">${t(profile?'账号说明':'设备说明')}<br>${t('标记提示')}</div>`,
 profile?button('logout','退出登录')+button('close','继续浏览','','primary'):
 button('reset','清除本机记录','refresh')+button('close','继续以游客身份使用','','primary'));
}
function hasGuestData(){return Object.keys(guestData.edits||{}).length>0}
function askMerge(){
 if(!profile)return;
 const records=[['收藏夹',guestData.favorite.filter(get).length],['下载记录',Object.keys(guestData.downloads).length],['已发布',guestData.published.filter(get).length]];
 dialog('regular','合并本机记录',userCard()+`<div class="merge-totals">${records.map(([label,n])=>`<div><b>${n}</b>${t(label)}</div>`).join('')}</div>
 <p class="hint">${t('合并说明')}</p>`,button('later','暂不合并')+button('merge','合并本机记录','','primary'));
}
async function connect(){
 if(!cloud||profile)return;
 dialog('regular','跨设备同步',`<p class="hint">${t('授权提示')}</p><p class="hint">${t('登录统计提示')}</p><div class="google-login">
 <button data-do="google" class="secondary" disabled>${t('登录准备中')}</button></div>`,button('close','继续以游客身份使用'));
 const b=el.querySelector('[data-do="google"]');
 try{
  await cloud.prepare();
  if(!b.isConnected)return;
  b.textContent=t('继续使用 Google');b.disabled=false;
 }catch{if(b.isConnected){account();notify(t('登录失败'))}}
}
async function login(b){
 if(!cloud||profile||b.disabled)return;
 b.disabled=true;loginRequested=true;
 try{await cloud.login(locale.lang)}
 catch(e){
  loginRequested=false;b.disabled=false;
  notify(t(e.code==='auth/popup-blocked'?'允许登录弹窗':
    ['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(e.code)?'已取消登录':'登录失败'));
 }
}
function status(key){
 syncLabel=key;
 const line=el.querySelector('[data-sync]');
 if(line&&profile)line.textContent=t(key);
}
function updateAccount(data){
 if(!profile)return;
 if(!data.first)Guest.visit(data,now);
 const changed=!!(data.language&&data.language!==db.language||data.theme&&data.theme!==db.theme);
 if(data.language&&data.language!==db.language&&!keepLanguage)locale.set(data.language,false);
 if(data.theme&&data.theme!==db.theme&&!keepTheme)setTheme(data.theme,false);
 db=data;refreshArrivals();
 if(changed){header();if(!lesson.hidden)drawLesson()}
 render();
 if(mode==='detail'&&detail){
   const like=el.querySelector('[data-do="like"]');
   if(like){
     const on=favorite(get(detail.id));
     like.classList.toggle('active',on);
     like.lastChild.textContent=t(on?'已收藏':'收藏');
   }
 }
 if(changed&&el.querySelector('[data-do="sync"]'))account();
 if(changed&&el.querySelector('[data-do="merge"]'))askMerge();
}
function switchAccount(person,data){
 // Restoring an existing Google session can finish during prepare(), before
 // the popup button is enabled. An open connect dialog is still a user action.
 const manual=loginRequested||!!el.querySelector('[data-do="google"]');
 let resumeDetail;
 epoch++;loginRequested=false;
 if(person&&!manual){
  // A returning session should keep a deep link's category and position.
  const priorView=detail;
  if(mode!=='welcome')close();
  if(priorView)resumeDetail=priorView;
 }else{close();clear(true);search.value='';bulk=null;draft=null}
 if(person){
  if(manual||!guestPref)guestPref={language:locale.lang,theme};
  profile=person;syncLabel='同步中';
  keepLanguage=locale.valid(params.get('lang'));keepTheme=['dark','light'].includes(params.get('theme'));
  if(data.language&&!keepLanguage)locale.set(data.language,false);
  if(data.theme&&!keepTheme)setTheme(data.theme,false);
  db=data;
 }else{
  profile=null;db=guestData;
  locale.set(guestPref.language,false);setTheme(guestPref.theme,false);
 }
 refreshArrivals();header();render();
 if(!lesson.hidden)drawLesson();
 if(!person){notify(t('已恢复游客模式'));return}
 if(!manual){
  if(mode==='welcome')welcome();
  if(resumeDetail)preview(get(resumeDetail.id),resumeDetail.index);
  return;
 }
 metric('library_login');
 if(hasGuestData())askMerge();else account();
}
async function signOut(force){
 if(!profile)return;
 if(!force&&cloud.pending()){
  dialog('regular','退出登录',`<p class="hint">${t('退出提示')}</p>`,button('account','取消')+button('logout-now','退出登录'));
  return;
 }
 try{await cloud.logout()}catch{notify(t('退出失败'))}
}
function news(){

 const updates=assets.filter(updated),partial=assets.filter(a=>!complete(a)&&downloads(a));
 dialog('regular','更新通知',`<div class="kicker">${t(recentLabel())}</div><button data-go="latest" class="notice">${icon('latest')}<div><b>${t('新增 {n} 份素材',recent.length)}</b><p>${t('待下载提醒',recent.filter(a=>!complete(a)).length)}</p></div>${icon('right',16)}</button>
 <button class="notice" data-do="updates">${icon('refresh')}<div><b>${t('{n} 份素材有新版',updates.length)}</b><p>${t('之前下载过的旧版本已更新。')}</p></div>${icon('right',16)}</button>
 <button class="notice" data-do="pending">${icon('download')}<b>${t('待处理')} · ${assets.filter(pending).length}</b>${icon('right')}</button>
 ${partial.length?'<div class="kicker">'+t('继续上次的下载')+'</div>':''}
 ${partial.slice(0,6).map(a=>`<button data-id="${a.id}" data-do="open" class="notice"><img src="${a.thumb}" alt=""><div><b>${safe(title(a))}</b><p>${t('还差 {n} 张',a.files.length-downloads(a))}</p></div>${icon('right',16)}</button>`).join('')}`);
}
function sortDialog(){
 dialog('regular','排序方式',Object.entries(sortNames).filter(([k])=>page==='branch'||!['asc','desc','name'].includes(k)).map(([k,v])=>`<button class="menu-row${active(sort===k)}" data-sort="${k}">${t(v)}${sort===k?icon('check',18):''}</button>`).join(''));
}
function filterDialog(){
 const src=source();
 const area=(key,label,values)=>{
  const facet=localized(page)&&['business','language'].includes(key);
  const scope=src.filter(a=>inTab(a,tab));
  return `<div class="filter-group"><h3>${t(label)}</h3><div class="options">${facetOptions(key,values,['','全部'],draft).map(([v,text])=>{
    const plan={...draft,[key]:v};
    if(key==='period')plan.date='';
    if(key==='business')plan.topic='';
    if(facet)reconcile(plan)
    const count=scope.filter(a=>matches(a,plan)).length;
    if(!count&&v&&v!==draft[key])return '';
    return `<button data-key="${key}" data-value="${v}" class="chip${active(v===draft[key])}">${safe(t(text))} <small>${count}</small></button>`
  }).join('')}</div></div>`;
 };
 const items=(k,opts)=>opts.filter(v=>src.some(a=>a[k+'s'].includes(v))).map(v=>[v,v]);
 const facets=localized(page)?mediaFacets(draft):null;
 const business=facets?facets.businesses.map(v=>[v,v]):page==='branch'?items('group',[...new Set(src.map(a=>a.group))]):items('group',groups[0]);
 const topics=facets?facets.topics.map(v=>[v,v]):items('sub',groups[1]);
 const formats=page==='set'?['3','4'].filter(v=>src.some(a=>a.files.length===Number(v))).map(v=>[v,t('{n} 张',v)]):[];
 const previous=mode==='filters'?el.querySelector('.dlg-body').scrollTop:0;
 const n=src.filter(a=>matches(a,draft)&&inTab(a,tab)).length;
 dialog('filters','筛选素材',
  (!kinds[page]&&page!=='newyear'?area('type','素材类型',Object.entries(kinds).filter(([k])=>src.some(a=>kindOf(a)===k))):'')+
  (facets?area('language',byLanguage[page].language,choicesFor(page).slice(0,2).filter(([k])=>src.some(a=>a.lang===k))):'')+
  (business.length?area('business','业务分类',business):'')+
  (topics.length?area('topic','主题',topics):'')+
  area('ext','文件格式',[...new Set(src.flatMap(a=>a.files.map(x=>x.ext)))].map(k=>[k,k]))+
  (page==='copy'?'':area('ratio','比例',[...new Set(src.flatMap(a=>[a.ratio,...a.files.map(x=>x.ratio)]).filter(Boolean))].map(k=>[k,k])))+
  (formats.length?area('format','格式',formats):'')+
  (!facets&&page!=='branch'?area('language','素材语言',[['km','柬文'],['zh','中文'],['en','英文'],['und','未标语言']].filter(([k])=>src.some(a=>a.lang===k))):'')+
  area('period','上线时间',[['1','今天'],['3','近 3 天'],['7','最近 7 天']])+
  `<label class="dated">${t('上线日期')}<input type="date" id="day" value="${safe(draft.date)}"></label>`+
  area('state','下载状态',Object.entries(tabNames).filter(([k])=>!['all','fav'].includes(k)))+
  area('fav','收藏夹',[['fav','已收藏']])+area('posted','已发布',[['posted','已发布']]),
  button('clear-draft','重置','refresh')+button('apply',t('查看 {n} 份素材',n),'','primary'));
 el.querySelector('.dlg-body').scrollTop=previous;
}
function preview(a,pos=0,origin=a.id,resume=null){
 const old=mode==='detail'&&detail?.id===a.id;
 const current=old&&el.querySelector('video');
 if(current&&!current.ended)resume={time:current.currentTime,playing:!current.paused};
 stopVideo();
 if(!old){detail={id:a.id,index:pos,origin};metric('library_view',{asset_type:a.type})}
 detail.index=pos;
 if(db.seen[a.id]!==a.version){db.seen[a.id]=a.version;save();side()}
 syncMedia();
 const file=a.files[pos], many=a.files.length>1, group=a.type==='set', isText=a.type==='copy',movie=!!a.duration;
 const mark=saved(a,pos),count=downloads(a),missing=a.files.length-count;
 const caption=a.postText;
 const adjacent=visible.some(x=>x.id===detail.origin)&&visible.length>1;
 let media='';
 if(movie)media=`<video playsinline controls preload="metadata" poster="${a.thumb}" src="${file.src}"></video>`;
 else if(isText)media=`<div class="reader">${safe(caption)}</div>`;
 else media=`<button data-do="zoom" class="zoom" aria-label="${t('放大图片')}"><img src="${file.src}" alt="${safe(title(a))}">${icon('zoom')}</button>`;
 const thumbs=many?`<div class="thumbnails">${a.files.map((x,i)=>`<button data-image="${i}" class="${active(i===pos)}" aria-label="${t('第 {n} 张',i+1)}"><img src="${x.src}" alt=""><span>${x.label||i+1}</span>${saved(a,i)?icon('check',14):''}</button>`).join('')}</div>`:'';
 const main=many?button('missing',missing?(count?t('补下载 {n} 张',missing):group?'下载整组':'下载全部款式'):'重新下载全部','download','primary'):isText?button('clip',db.copied[a.id]===a.version?'再次复制':'复制文案','duplicate','primary'):button('quick',pair(a)?editionDownload(a,mark):mark?'重新下载':updated(a)?'下载新版':'下载','download','primary');
 const second=many?button('quick',mark?'重下当前':'下载单张','download'):isText?button('quick','下载 TXT','download'):'';
 const copyAction=caption&&!isText?button('clip','复制文案','duplicate','secondary post-action'):'';
 const tools=`<div class="detail-btns">${button('share','分享','arrow')}${button('like',favorite(a)?'已收藏':'收藏','heart','secondary'+active(favorite(a)))}${button('published',published(a)?'已发布':'标记已发布',published(a)?'done':'posted','secondary'+active(published(a)))}</div>`;
 const copyArea=caption&&!isText?`<section class="associated" aria-label="${t('发帖文案')}">
  <div><b>${icon('copy',16)}${t('发帖文案')}</b><span>${a.lang==='und'?t('柬文'):langName(a)}</span></div>
  <p lang="${a.lang==='und'?'km':a.lang}">${safe(caption.slice(0,-PostCopy.tags.length))}<span lang="en">${PostCopy.tags}</span></p>
 </section>`:'';

 const branch=a.type==='branch'?button('pin',db.pin===a.id?'已设为我的网点':'设为我的网点','pin','menu-row'):'';
 const recorded=mark?`<div class="record">${icon('done',15)} ${t(db.downloads[fileKey(a,pos)].confirmed?'已下载':'已发起下载')} · ${stamp(db.downloads[fileKey(a,pos)].time)}${db.downloads[fileKey(a,pos)].confirmed?'':button('verify','确认已保存','','text-btn')}<button data-do="forget">${t('撤销记录')}</button></div>`:'';
 const body=`<div class="detail-wrap"><div class="viewer"><div class="stage">${media}
 ${!isText&&(many||adjacent)?`<button class="prev round" data-step="-1" aria-label="${t('上一张')}">${icon('left')}</button><button class="next round" data-step="1" aria-label="${t('下一张')}">${icon('right')}</button>`:''}
 </div>${thumbs}</div>
 <div class="description"><div class="eyebrow">${t(kinds[kindOf(a)])}<em>·</em>${t(a.group)}<em>·</em>${localized(a.type)?langFlag(a):''} ${langName(a)}</div>
 <h2>${safe(title(a))}</h2><div class="details-meta">${file.label||shortID(a)} · ${dateText(a.age)} · ${movie?t(a.ratio)+' · '+lengthText(a.duration)+' · ':''}${a.type==='branch'?'PNG':sizeText(file.bytes)}</div>
 ${updated(a)?'<div class="update-tip">'+t('旧版已下载，本次有新版可用。')+'</div>':''}
 ${editionButtons(a)}
 ${many?`<div class="progress"><div><b>${group?t('组图'):t('同系列款式')} · ${t('{n} 张',a.files.length)}</b><span>${t(statusOf(a))} ${count}/${a.files.length}</span></div><progress max="${a.files.length}" value="${count}"></progress><small>${file.label?safe(title(a,file)):t('发帖顺序')+' · '+t('第 {n} 张',pos+1)}</small></div>`:''}
 ${recorded}${copyArea}${tools}${branch}

 </div></div>`;
 const position=old?el.querySelector('.dlg-body').scrollTop:0;
 dialog('detail',many?(group?t('Facebook 组图'):t('同系列海报'))+' · '+(pos+1)+' / '+a.files.length:'素材预览',body,copyAction+second+main);
 el.querySelector('.dlg-body').scrollTop=position;
 const v=el.querySelector('video');
 if(v){
  const backup=file.videoRevision&&ImageHost.videoBackup(file.src,file.videoRevision);
  if(backup)v.onerror=()=>{
    if(el.querySelector('video')!==v)return;
    v.onerror=null;
    if(v.currentTime>0)resume={time:v.currentTime,playing:!v.paused};
    v.src=backup;
  };
  v.onloadedmetadata=()=>{
    if(el.querySelector('video')!==v)return;
    const at=resume?.time??db.played[a.id];
    if(Number.isFinite(at)&&at>0&&at<v.duration)v.currentTime=at;
    if(resume?.playing)v.play().catch(()=>{});
  };
  let checkpoint=0;
  v.ontimeupdate=()=>{if(Date.now()-checkpoint>15000&&detail?.id===a.id){checkpoint=Date.now();stopVideo()}};
  v.onpause=()=>{if(detail?.id===a.id)stopVideo()};
  v.onended=()=>{if(el.querySelector('video')!==v)return;db.played[a.id]='end';save()};
 }
}
function step(delta){
 const a=get(detail.id);
 if(a.files.length>1)preview(a,(detail.index+delta+a.files.length)%a.files.length);
 else if(visible.length>1){const i=visible.findIndex(x=>x.id===detail.origin);if(i>=0)preview(visible[(i+delta+visible.length)%visible.length])}
}
function refreshDetail(){if(detail&&mode==='detail')preview(get(detail.id),detail.index)}
function alter(list,id){
 const array=db[list],idx=array.indexOf(id);
 if(idx<0)array.push(id);else array.splice(idx,1);
 save();render();
}
async function clip(a){
 const text=a.postText,owner=epoch;
 if(!text)return;
 try{await navigator.clipboard.writeText(text)}
 catch{
  if(owner!==epoch)return;
  dialog('regular','请长按或全选复制',`<textarea readonly class="copyable">${safe(text)}</textarea>`);
  el.querySelector('textarea').select();return;
 }
 if(owner!==epoch)return;
 db.copied[a.id]=a.version;metric('library_copy',{asset_type:a.type});save();
 if(a.type==='copy'){render();refreshDetail()}
 notify(t('文案已复制'));
}
async function share(a){
 const url=mediaURL();url.searchParams.delete('q');
 try{
  if(navigator.share)await navigator.share({title:title(a),text:a.postText||title(a),url:url.href});
  else{await navigator.clipboard.writeText(url.href);notify(t('链接已复制'))}
 }catch(e){if(e.name!=='AbortError')prompt(t('分享'),url.href)}
}
function reportDownload(mode,count,items,owner){
 // A disabled reporting service must not change the outcome of a transfer.
 try{
  window.trackAssetDownload?.(mode,count);
  LibraryUsage.report(items,metric);
 }catch{}
 if(profile&&owner===epoch)cloud?.countDownload();
}
function record(entries,confirmed=false){
 Guest.record(db,entries,confirmed);save();
}
async function single(a,index,refresh=true){
 if(transfer)return false;
 const owner=epoch;
 const controller=new AbortController();transfer=controller;
 const item={a,index,...a.files[index]};
 try{
  await Transfers.one(item,controller.signal);
  if(transfer!==controller)return false;
  record([item]);reportDownload('single',1,[item],owner);
  render();if(refresh)refreshDetail();notify(t('已发起下载'));return true;
 }catch(e){if(e.name!=='AbortError')notify(t('下载失败，请重试'));return false}
 finally{if(transfer===controller)transfer=null}
}
function entriesOf(list){
 return list.flatMap(a=>a.files.map((file,index)=>({a,index,...file})));
}
function setDownloads(a){
 const list=entriesOf([a]);
 const pending=list.filter(x=>!saved(a,x.index));
 if(pending.length===1){single(a,pending[0].index);return}
 if(!pending.length&&!confirm(t('重复提醒')))return;
 const items=pending.length?pending:list;
 dialog('regular','按顺序保存图片',`<p class="hint">${t('逐张说明',list.length-items.length)}</p>${items.map(x=>`<button class="notice" data-one="${x.index}"><img src="${x.src}" alt=""><b>${x.label||t('第 {n} 张',x.index+1)}</b>${icon('download',17)}</button>`).join('')}`,button('back-item','返回详情','left')+button('save-set',t('逐张下载 {n} 张',items.length),'download','primary'));
}
function multiSelect(ids){
 const remove=ids.every(id=>selected.has(id));
 for(const id of ids)if(remove)selected.delete(id);else selected.add(id);
 multi=true;results();showMulti();controls(source().filter(a=>matches(a)));
}
function editionBreakdown(all,entries){
 const type=all[0]?.a.type;
 if(!localized(type)||!all.every(x=>x.a.type===type)||!all.some(x=>pair(x.a)))return '';
 return `<div class="batch-languages">${choicesFor(type).slice(0,2).map(([lang,label])=>{
   const files=all.filter(x=>x.a.lang===lang);
   if(!files.length)return '';
   const n=entries.filter(x=>x.a.lang===lang).length;
   return `<div>${flag(lang)}${t(label)}<b>${n} / ${files.length}</b></div>`;
 }).join('')}</div>`;
}
function batchDialog(){
 const all=entriesOf(bulk.items),skip=all.filter(x=>bulk.skip&&saved(x.a,x.index)),entries=all.filter(x=>!bulk.skip||!saved(x.a,x.index));
 bulk.entries=entries;
 const text=entries.length?t('下载 {n} 个文件',entries.length):'没有待下载文件';
 const known=all.filter(x=>saved(x.a,x.index));
 dialog('regular','批量下载',`<div class="bulk-covers">${bulk.items.slice(0,4).map(a=>a.type==='copy'?icon('copy',30):`<img src="${a.thumb}" alt="">`).join('')}<span>${t('已选 {n} 份素材',bulk.items.length)}</span></div>
 <label class="switchline"><span>${t('跳过已有记录的文件')}</span><input id="skip" type="checkbox" ${bulk.skip?'checked':''}></label>
 <p class="muted">${t(all.some(x=>pair(x.a))?(all.every(x=>x.a.type==='set')?'按张记录':'分开记录'):'版本说明')}</p>
 <div class="stats"><div>${t('已有记录')} <b>${known.length}</b></div><div>${t('已下载')} <b>${known.filter(x=>db.downloads[fileKey(x.a,x.index)].confirmed).length}</b></div><div>${t('仅已发起')} <b>${known.filter(x=>!db.downloads[fileKey(x.a,x.index)].confirmed).length}</b></div><div>${t('所选文件')} <b>${t('{n} 个',all.length)}</b></div><div>${t('自动跳过')} <b>${t('{n} 个',skip.length)}</b></div><div>${t('本次下载')} <b>${t('{n} 个',entries.length)}${entries.some(x=>x.a.type==='branch')?'':' · '+sizeText(entries.reduce((n,x)=>n+x.bytes,0))}</b></div></div>
 ${editionBreakdown(all,entries)}<p class="muted">${t('批量说明')}${entries.some(x=>x.a.type==='branch')?' '+t('头像格式'):''}</p>`,
 button('close','返回')+button('download-files',text,'download','primary',entries.length?'':'disabled'));
}
// Call share inside the tap handler. Preparing several originals can take
// longer than the browser's transient user activation window.
function offerPhotos(files,start,batch,total,signal){
 return new Promise((resolve,reject)=>{
  const end=start+files.length;
  const thumbs=batch.slice(0,4).map(x=>`<img src="${safe(x.a.type==='set'?x.src:x.a.thumb)}" alt="">`).join('');
  dialog('regular','保存到相册',`<div class="bulk-covers">${thumbs}<span>${start+1}–${end} / ${total}</span></div>
   <p class="hint" role="status">${t('相册说明')}</p>`,
    button('separate','逐个下载','download')+button('photos',t('保存 {n} 张图片',files.length),'arrow','primary'));
  const native=el.querySelector('[data-do="photos"]'),direct=el.querySelector('[data-do="separate"]');
  const cancel=()=>reject(signal.reason);
  signal.addEventListener('abort',cancel,{once:true});
  const finish=shared=>{
    signal.removeEventListener('abort',cancel);
    resolve(shared);
  };
  direct.onclick=()=>finish(false);
  native.onclick=async()=>{
    native.disabled=direct.disabled=true;
    try{
      await navigator.share({files});
      finish(true);
    }catch(e){
      if(signal.aborted)return;
      direct.disabled=false;
      if(e.name==='AbortError')native.disabled=false;
      else el.querySelector('.hint').textContent=t('相册不可用');
    }
  };
 });
}
function checkDownloads(list){
 dialog('regular','已发起下载',`<p class="hint">${t('检查下载说明')}</p><div class="retry-files"></div>`,button('close','关闭','','primary'));
 // Multiple automatic downloads can be blocked without notifying the page.
 // Keep a manual path to each file without repeating the entire selection.
 const rows=el.querySelector('.retry-files');
 let offset=0;
 function more(){
   const end=Math.min(list.length,offset+30);
   for(;offset<end;offset++){
     const item=list[offset],b=document.createElement('button');
     b.className='notice';
     b.innerHTML=`<b>${safe(title(item.a))}${item.a.files.length>1?' · '+t('第 {n} 张',item.index+1):''}</b>${icon('download',18)}`;
     b.onclick=async()=>{
       b.disabled=true;
       try{if(await single(item.a,item.index,false))b.lastElementChild.outerHTML=icon('done',18)}
       finally{b.disabled=false}
     };
     rows.append(b);
   }
   if(offset<list.length){
     const next=document.createElement('button');
     next.className='menu-row';next.textContent=t('加载更多');
     next.onclick=()=>{next.remove();more()};rows.append(next);
   }
 }
 more();
}
async function startTransfer(setOnly=false){
 const list=setOnly?entriesOf([get(detail.id)]).filter(x=>el.querySelector('[data-one="'+x.index+'"]:enabled')):bulk.entries;
 if(!list.length||transfer)return;
 const controller=new AbortController();transfer=controller;
 const original=detail,owner=epoch,delivered=[];let count=0;
 const progress=n=>{
   if(transfer!==controller)return;
   if(!n||!el.querySelector('progress'))dialog('regular','准备下载','<div class="progress"><div>'+t('本次下载')+' <span id="count"></span></div><progress max="'+list.length+'"></progress></div>',button('close','取消'));
   el.querySelector('progress').value=n;$('#count').textContent=n+' / '+list.length;
 };
 const album=Transfers.supportsAlbum(list)?async(files,start,batch)=>{
   const shared=await offerPhotos(files,start,batch,list.length,controller.signal);
   progress(start+files.length);
   return shared;
 }:null;
 progress(0);
 try{
   const direct=await Transfers.run(list,controller.signal,items=>{
     if(transfer!==controller)return;
     record(items);count+=items.length;delivered.push(...items);
   },progress,album);
   if(transfer!==controller)return;
   transfer=null;
   if(setOnly)preview(get(original.id),original.index);
   else{
     close();selected.clear();multi=false;bulk=null;
     if(direct&&list.length>1){checkDownloads(list);return}
   }
   notify(t(direct?'请检查浏览器下载记录，缺图可单独重下':'请在相册中确认')+' · '+pluralFile(count));
 }catch(e){
   if(transfer!==controller)return;
   transfer=null;
   if(setOnly)preview(get(original.id),original.index);
   else close();
   notify(t(e.name==='AbortError'?'已取消':'下载失败，请重试')+' · '+count+'/'+list.length);
 }finally{
   if(count)reportDownload(setOnly?'set':'batch',count,delivered,owner);
   render();
 }
}
for(const el of $$('[data-icon]'))el.outerHTML=icon(el.dataset.icon);
const lesson=$('#lesson'),langToggle=$('#current-lang'),langMenu=$('#lang-options');
const guide=LibraryGuide;
let lessonIndex=guide.parse(params.get('step'));
let lastChapter=lessonIndex==='map'?0:lessonIndex;
let lastY=0;
const flags={
 km:'<path fill="#143998" d="M0 0h30v20H0z"/><path fill="#df123b" d="M0 5h30v10H0z"/><path fill="white" d="M8 13h14v.9H8zm1-1h12v.7H9zm1-.5v-1.2l1-2 1 2h1l2-4.5 2 4.5h1l1-2 1 2v1.2z"/>',
 en:'<path fill="#173578" d="M0 0h30v20H0z"/><path stroke="white" stroke-width="4" d="m0 0 30 20M0 20 30 0"/><path stroke="#df173e" stroke-width="1.6" d="m0 0 30 20M0 20 30 0"/><path stroke="white" stroke-width="7" d="M0 10h30M15 0v20"/><path stroke="#df173e" stroke-width="4" d="M0 10h30M15 0v20"/>',
 zh:'<path fill="#e62c20" d="M0 0h30v20H0z"/><g fill="#ffe444"><path d="m5 2 1 2.8H9L6.6 6.5 7.5 9 5 7.5 2.5 9l.9-2.5L1 4.8h3z"/><circle cx="10" cy="2" r=".7"/><circle cx="12" cy="4.4" r=".7"/><circle cx="12" cy="7.4" r=".7"/><circle cx="10" cy="10" r=".7"/></g>'
};
function flag(c){return `<svg class="country" viewBox="0 0 30 20" aria-hidden="true">${flags[c]}</svg>`}
function languageMenu(open){
 langToggle.setAttribute('aria-expanded',String(open));
 langMenu.hidden=!open;
}
function header(){
 const learning=!lesson.hidden;
 document.title='LODA · '+(learning?(lessonIndex==='map'?t('操作流程图'):guide.stepTitle(lessonIndex)):t('代理素材库'));
 $('.wordmark strong').textContent=t('代理素材库');
 const photo=$('.profile img');photo.referrerPolicy='no-referrer';photo.setAttribute('src',avatar());
 search.placeholder=t('搜索素材名称、编号或关键词');
 search.setAttribute('aria-label',search.placeholder);
 $('.mode').textContent=theme==='dark'?'☾':'☀';
 $('.mode').title=t(theme==='dark'?'浅色':'深色');
 $('.mode').setAttribute('aria-label',$('.mode').title);
 $('#temporary').textContent=t('临时记录');
 const help=$('.manual');
 help.title=t(learning?'返回素材库':'使用指南');
 help.innerHTML=icon(learning?'left':'guide')+'<span>'+help.title+'</span>';
 for(const [sel,key] of [['.profile','我的空间'],['.bell','更新通知'],['#bottom','快捷导航'],['#results','素材列表'],['.manual',help.title]])$(sel).setAttribute('aria-label',t(key));
 langToggle.innerHTML=flag(locale.lang)+`<span>${locale.languages[locale.lang]}</span>`+icon('right',14);
 langToggle.setAttribute('aria-label',t('切换语言')+' · '+locale.languages[locale.lang]);
 langMenu.innerHTML=Object.entries(locale.languages).map(([c,label])=>`<button data-lang="${c}" lang="${c}" aria-pressed="${c===locale.lang}">${flag(c)}${label}${c===locale.lang?icon('check',16):''}</button>`).join('');
}
function changeLanguage(code){
 languageMenu(false);locale.set(code,!profile);metric('library_language');
 if(profile){keepLanguage=false;db.language=code;save()}
 header();render();if(!lesson.hidden)drawLesson();
 if(mode==='welcome'){
   welcome();el.querySelector('[data-lang][aria-pressed=true]').focus({preventScroll:true});return;
 }
 langToggle.focus({preventScroll:true});
}
document.addEventListener('click',e=>{if(!e.target.closest('#language'))languageMenu(false)});
document.addEventListener('focusin',e=>{if(!e.target.closest('#language'))languageMenu(false)});
function drawLesson(){
 const map=lessonIndex==='map';
 lesson.innerHTML=guide.tools(lessonIndex,lastChapter)+(map?flowchart():guide.chapter(lessonIndex));
 const entry=lesson.querySelector('[aria-current="step"]');
 if(entry)entry.parentElement.scrollTop=entry.offsetTop-entry.parentElement.clientHeight/2;
}
function flowchart(){
 function node(id,n,ico,key,copy){
   return `<button class="step step-${id}" data-practice="${id}">
     <span class="step-head"><span class="num">${n}</span><strong>${t(key)}</strong>${icon(ico,22)}</span>
     <span class="step-text">${t(copy)}</span>
     <span class="try">${t('试一试')} ${icon('arrow',14)}</span>
   </button>`;
 }
 return `<div class="lesson-top"><div><h1>${t('操作流程图')}</h1><p>${t('入门摘要')}</p></div></div>
 <div class="roadmap">
   <div class="flow intro">
    ${node('language','01','globe','选择语言','步骤语言')}
    ${node('find','02','search','浏览和搜索','步骤搜索')}
    ${node('preview','03','zoom','预览并检查','步骤预览')}
   </div>
   <div class="join"></div>
   <h2 class="fork"><span>04</span> ${t('选择下载方式')}</h2>
   <div class="flow options">
    ${node('single','A','download','单张或视频','步骤单张')}
    ${node('set','B','layers','补齐组图','步骤补齐')}
    ${node('batch','C','select','批量去重','步骤批量')}
   </div>
   <div class="join"></div>
   <div class="flow finish">
    ${node('post','05','copy','复制并发布','步骤发布')}
    ${node('past','06','history','查看下载记录','步骤历史')}
   </div>
 </div>
 <p class="guide-note">${icon('info',18)}<span>${t(profile?'账号说明':'学习提示')}</span></p>
 <div class="lesson-end">${button('learn','返回素材库','left','primary')}<span>${t('步骤练习')}</span></div>`;
}
function showLesson(open){
 close();languageMenu(false);
 if(open&&lesson.hidden)lastY=scrollY;
 lesson.hidden=!open;document.body.classList.toggle('learning',open);
 const url=new URL(location.href);
 if(open){url.searchParams.set('guide','1');url.searchParams.set('step',guide.key(lessonIndex));drawLesson()}
 else {lesson.replaceChildren();url.searchParams.delete('guide');url.searchParams.delete('step')}
 history.replaceState(null,'',url);header();
 window.scrollTo(0,open?0:lastY);
}
function goLesson(value){
 lessonIndex=guide.parse(value);
 if(lessonIndex!=='map')lastChapter=lessonIndex;
 showLesson(true);
 const target=lesson.querySelector('.jump-step select')?.offsetWidth?$('#jump-lesson'):lesson.querySelector('h1');
 target?.focus({preventScroll:true});
}
lesson.addEventListener('change',e=>{if(e.target.id==='jump-lesson')goLesson(e.target.value)});
function enlargeLesson(b){
 const zoom=`<button class="whole-screen" data-do="magnify" aria-label="${guide.label('full')}" aria-pressed="false">${b.querySelector('svg').outerHTML}</button>`;
 dialog('screen-shot',guide.stepTitle(lessonIndex),zoom,
   `<span>${guide.label('screen')}</span>`+button('magnify',guide.label('full'),'zoom'));
}
function zoomLesson(){
 const image=el.querySelector('.whole-screen');
 const full=image.getAttribute('aria-pressed')!=='true';
 image.setAttribute('aria-pressed',String(full));
 const label=guide.label(full?'fit':'full');
 image.setAttribute('aria-label',label);
 el.querySelector('.dlg-foot button').innerHTML=icon('zoom',17)+label;
 const box=el.querySelector('.dlg-body');
 // Center on the first annotated action, including controls at the very bottom.
 const pin=image.querySelector('circle'),r=image.querySelector('rect');
 const mid=(start,size,center)=>(Number(r.getAttribute(start))+Number(r.getAttribute(size))/2+Number(pin.getAttribute(center)))/2;
 const x=mid('x','width','cx')/390, y=mid('y','height','cy')/844;
 box.scrollTo(full?x*image.offsetWidth-box.clientWidth/2:0,full?y*image.offsetHeight-box.clientHeight/2:0);
}
function preparePrint(){
 if(lesson.hidden||lessonIndex==='map'||lesson.querySelector('.print-guide'))return;
 lesson.insertAdjacentHTML('beforeend',`<div class="print-guide">${guide.printPages()}</div>`);
}
window.addEventListener('beforeprint',preparePrint);
window.addEventListener('afterprint',()=>lesson.querySelector('.print-guide')?.remove());
async function printLesson(){
 preparePrint();
 const images=[...lesson.querySelectorAll('.print-guide image')];
 await Promise.all(images.map(node=>{
   const img=new Image();img.src=node.getAttribute('href');return img.decode();
 }));
 await document.fonts.ready;
 if(!lesson.hidden)window.print();
}
function tryStep(id){
 if(id==='language')return practice('language');
 showLesson(false);
 if(['guest','login','merge','logout'].includes(id)){account();return}
 if(id==='latest'||id==='history'){navigate(id);return}
 if(id==='set'||id==='missing'){
   navigate('set');
   const a=id==='missing'&&visible.find(a=>downloads(a)&&!complete(a))||visible[0];
   if(a)preview(a);
   return;
 }
 if(id==='caption'||id==='posted'){navigate('copy');if(visible.length)preview(visible[0]);return}
 navigate('poster');
 if(id==='search')search.focus();
 if(id==='batch'){multi=true;render();reveal()}
 if(id==='single'&&visible.length)preview(visible.find(a=>a.files.length===1)||visible[0]);
}
function practice(id){
 showLesson(false);
 if(id==='language'){languageMenu(true);langMenu.querySelector('[aria-pressed=true]').focus();return}
 if(id==='past'){navigate('history');return}
 navigate('latest');
 if(id==='find'){applyTab('left');search.focus();return}
 if(id==='batch'){multiSelect(visible.slice(0,2).map(a=>a.id));reveal();return}
 const row=visible.find(a=>a.type===({set:'set',post:'copy'}[id]||'poster'));
 if(row)preview(row);
}
function applyTab(t){tab=t;render()}
function reveal(){
 const bar=$('#controls').getBoundingClientRect();
 if(bar.top>$('#head').getBoundingClientRect().bottom+8||bar.top<0)$('#controls').scrollIntoView({block:'start'});
}
document.addEventListener('click',async e=>{
 if(e.target.closest('a[href^="map/"]'))metric('map_open');
 const b=e.target.closest('button');
 if(!b){if(e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}return}
 const d=b.dataset;
 if(d.do==='languages'){languageMenu(langMenu.hidden);return}
 if(d.lang){changeLanguage(d.lang);return}
 if(d.do==='learn'){showLesson(lesson.hidden);return}
 if(d.do==='theme'){
  setTheme(theme==='dark'?'light':'dark',!profile);
  if(profile){keepTheme=false;db.theme=theme;save()}
  header();render();return
 }
 if(d.lesson){goLesson(d.lesson);return}
 if(d.nextScreen){
   const target=lesson.querySelector('[data-shot="'+d.nextScreen+'"]');
   target.focus({preventScroll:true});target.closest('.guide-slide').scrollIntoView({block:'start'});return
 }
 if(d.shot!=null){enlargeLesson(b);return}
 if(d.do==='magnify'){zoomLesson();return}
 if(d.do==='print-guide'){
   b.disabled=true;
   try{await printLesson()}catch{notify(guide.label('failed'))}finally{b.disabled=false}
   return
 }
 if(d.try!=null){tryStep(GuideSteps[Number(d.try)].id);return}
 if(d.practice){practice(d.practice);return}
 if(d.go&&!lesson.hidden)showLesson(false);
 if(d.go){metric('library_category',{asset_type:d.go});navigate(d.go);return}
 if(d.tab){applyTab(d.tab);return}
 if(d.kind){filter.type=filter.type===d.kind?'':d.kind;filter.inbox=filter.type?'recent':'';tab='all';render();reveal();return}
 if('art'in d){chooseFacet('language',d.art);return}
 if(d.do==='paired'){
   if(!filter.paired){filter.business='';filter.topic=''}
   chooseFacet('paired',filter.paired?'':'1');return
 }
 if('business'in d){chooseFacet('business',d.business);return}
 if('topic'in d){chooseFacet('topic',d.topic);return}
 if(d.edition){
   const other=get(d.edition);
   if(other&&other.id!==detail.id&&pair(get(detail.id))?.includes(other)){
     const current=get(detail.id),video=el.querySelector('video');
     const position=current.type==='set'?Math.min(detail.index,other.files.length-1):0;
     const resume=video&&current.timeline&&current.timeline===other.timeline&&current.duration===other.duration?{time:video.ended?0:video.currentTime,playing:!video.paused}:null;
     preview(other,position,detail.origin,resume);
     el.querySelector('.editions .active').focus({preventScroll:true});
   }
   return
 }
 if(d.remove){if(d.remove==='business')filter.topic='';filter[d.remove]='';render();return}
 if(d.sort){sort=d.sort;close();render();top();return}
 if(d.key){
   draft[d.key]=d.value===draft[d.key]?'':d.value;
   if(d.key==='period')draft.date='';
   if(d.key==='business')draft.topic=defaultTopic(draft);
   reconcile(draft);filterDialog();return
 }
 if(d.range){multiSelect(sections.get(d.range).map(a=>a.id));return}
 if(d.step){step(Number(d.step));return}
 if(d.image!=null){preview(get(detail.id),Number(d.image));return}
 const a=get(b.closest('[data-id]')?.dataset.id||detail?.id);
 if(d.one!=null){
   if(await single(a,Number(d.one),false)){b.disabled=true;b.lastElementChild.outerHTML=icon('done',19);if(!el.querySelector('[data-one]:enabled'))preview(a,detail.index)}
   return;
 }
 switch(d.do){
  case 'welcome':welcome();break;
  case 'news':news();break;
  case 'account':account();break;
  case 'connect':await connect();break;
  case 'google':await login(b);break;
  case 'sync':cloud.resume(true);break;
  case 'ask-merge':askMerge();break;
  case 'later':account();break;
  case 'merge':if(profile){const count=cloud.merge(guestData);account();notify(t(count?'已合并本机记录':'无需合并'))}break;
  case 'logout':case 'logout-now':await signOut(d.do==='logout-now');break;
  case 'more':extend();break;
  case 'share':await share(a);break;
  case 'pending':navigate('grid');filter.inbox='pending';render();break;
  case 'verify':db.downloads[fileKey(a,detail.index)].confirmed=true;save();render();refreshDetail();break;
  case 'reset':dialog('regular','清除本机记录','<p class="hint">'+t('清除说明')+'</p>',button('close','取消')+button('restore','确认清除','','primary'));break;
  case 'restore':if(!profile){db=Guest.initial();Guest.visit(db,Date.now());refreshArrivals();save();navigate('latest')}break;
  case 'close':close();break;
  case 'sort':sortDialog();break;
  case 'filter':draft={...filter};filterDialog();break;
  case 'clear-draft':draft=filters();if(localized(page))draft.language=filter.language;filterDialog();break;
  case 'apply':filter={...draft};close();render();reveal();break;
  case 'unsort':sort='new';render();break;
  case 'clear':filter={...filters(),language:''};search.value='';tab='all';sort='new';render();break;
  case 'empty':{
   if(localized(page)){
    const language=filter.language;clear();filter.language=language;search.value='';render();top();
   }else navigate(['posted','heart'].includes(page)?'grid':page);
   break
  }
  case 'updates':navigate('grid');applyTab('update');break;
  case 'unseen':clear();filter.inbox='recent';applyTab(recent.every(complete)?'done':'left');reveal();break;
  case 'multi':multi=!multi;selected.clear();render();break;
  case 'select':multiSelect([a.id]);break;
  case 'all':multiSelect(visible.map(a=>a.id));break;
  case 'confirm':bulk={items:assets.filter(a=>selected.has(a.id)).sort(order),skip:true};batchDialog();break;
  case 'download-files':await startTransfer();break;
  case 'open':{
   preview(a);break
  }
  case 'post':{
   preview(a);
   el.querySelector('.detail-wrap').classList.add('post-view');
   el.querySelector('.post-action').focus({preventScroll:true});break
  }
  case 'zoom':el.querySelector('.stage').classList.toggle('zoomed');break;
  case 'pin':db.pin=db.pin===a.id?'':a.id;save();render();refreshDetail();notify(db.pin?t('已保存我的网点'):t('已取消置顶'));break;
  case 'like':alter('favorite',a.id);if(favorite(a))metric('library_favorite',{asset_type:a.type});refreshDetail();notify(favorite(a)?t('已加入我的收藏'):t('已取消收藏'));break;
  case 'published':alter('published',a.id);refreshDetail();notify(published(a)?t(profile?'已标记为发布':'已标记为发布 · 仅在本机记录'):t('已取消发布标记'));break;
  case 'clip':await clip(a);break;
  case 'quick':{
   const i=detail?.index||0;
   if(!saved(a,i)||confirm(t('重复提醒')))await single(a,i);
   break
  }
  case 'forget':Guest.undo(db,a,detail.index);save();render();refreshDetail();notify(t('已撤销此文件的下载记录'));break;
  case 'missing':setDownloads(a);break;
  case 'back-item':preview(a,detail.index);break;
  case 'save-set':await startTransfer(true);break;
 }
});
el.addEventListener('cancel',e=>{e.preventDefault();close()});
document.addEventListener('change',e=>{if(e.target.id==='day'){draft.date=e.target.value;draft.period='';filterDialog()}});
document.addEventListener('change',e=>{
 if(e.target.id==='share-activity'&&!cloud?.usage?.choose(e.target.checked)){
   e.target.checked=!!cloud?.usage?.enabled();notify(t('未能保存设置'));
 }
});
document.addEventListener('change',e=>{if(e.target.id==='skip'){bulk.skip=e.target.checked;batchDialog()}});
window.addEventListener('storage',e=>{
 const toggle=el.querySelector('#share-activity');
 if(toggle&&profile&&(!e.key||e.key.startsWith('loda.v2.activity.optin.')))toggle.checked=!!cloud.usage?.enabled();
});
function refineSearch(){
 // Search starts globally from a category. Keep any explicit filters applied
 // to the whole library or search results while the query is being refined.
 if(search.value.trim()&&page!=='latest'){
   const fromGrid=page==='grid';
   page='latest';
   if(!fromGrid)clear();
 }
 render();top();
}
search.addEventListener('input',refineSearch);
document.addEventListener('keydown',e=>{
 if(!langMenu.hidden&&e.key==='Escape'){languageMenu(false);langToggle.focus();return}
 if(!lesson.hidden){
   if(el.open||!langMenu.hidden||e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==='Escape')showLesson(false);
   if(lessonIndex==='map'||e.target.tagName==='SELECT')return;
   const next=lessonIndex+({ArrowLeft:-1,ArrowRight:1}[e.key]||0);
   if(next!==lessonIndex&&next>=0&&next<guide.count){e.preventDefault();goLesson(guide.key(next))}
   return;
 }
 if(mode==='detail'&&e.target.tagName!=='VIDEO'&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
 if(!el.open&&e.key==='/'&&document.activeElement!==search){e.preventDefault();search.focus()}
 if(e.target===search&&e.key==='Enter')search.blur();
});
let gesture=null;
el.addEventListener('touchstart',e=>{
 const p=e.touches[0];gesture=e.target.closest('.stage:not(.zoomed)')&&e.touches.length===1?[p.clientX,p.clientY]:null;
},{passive:true});
el.addEventListener('touchend',e=>{
 if(!gesture||!detail||e.touches.length)return;
 const p=e.changedTouches[0],dx=p.clientX-gesture[0],dy=p.clientY-gesture[1];gesture=null;
 if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)step(dx<0?1:-1)
},{passive:true});
window.addEventListener('pagehide',stopVideo);
for(const a of assets){
 a.age=today-Guest.day(a.time);
 a.day=new Date(Guest.day(a.time)*86400000).toISOString().slice(0,10);
 a.hay=textFor(a);
 a.postText=PostCopy.forItem(a);
}
const restoring=LibraryCloud.enabled(location.hostname)&&LibraryCloud.returning();
if(restoring){
 let language='km',guestTheme='light';
 try{
  const original=localStorage.getItem(locale.storageKey);
  if(locale.valid(original))language=original;
  if(localStorage.getItem('loda:theme')==='dark')guestTheme='dark';
 }catch{}
 guestPref={language,theme:guestTheme};
}
setTheme(theme,!restoring);
if(locale.valid(params.get('lang')))locale.set(params.get('lang'),!restoring);
db=await storage.open(data=>{
 guestData=data;guestValues=LibraryState.trackGuest(data);
 if(!profile){db=data;refreshArrivals();render()}
});
guestValues=LibraryState.trackGuest(db);
// The version redirect creates a new navigation entry even on reload.
let sameVisit=false;
try{
 const key='loda.agency.v2.visit';
 sameVisit=now-Number(sessionStorage.getItem(key))<1800000;
 sessionStorage.setItem(key,String(now));
}catch{}
Guest.visit(db,now,sameVisit);
save();
refreshArrivals();
restoreMedia();header();render();
if('IntersectionObserver' in window)new IntersectionObserver(([r])=>{if(r.isIntersecting&&!el.open)extend()},{rootMargin:'300px'}).observe($('#more'));
const chosen=get(params.get('asset'));
const showLinked=()=>preview(chosen,Math.min(chosen.files.length-1,Math.max(0,parseInt(params.get('image'),10)-1||0)));
if(chosen&&!restoring)showLinked();
else if(params.get('guide')==='1')showLesson(true);
$('#fallback').hidden=true;
if(LibraryCloud.enabled(location.hostname)){
 cloud=LibraryCloud.open({guard:LibraryState.schema(assets,Guest.fileKey),guest:Guest,
   status,swap:switchAccount,update:updateAccount,storageFailed:()=>{$('#temporary').hidden=false}});
 window.addEventListener('online',()=>cloud.resume(true));
 window.addEventListener('focus',()=>cloud.resume());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)cloud.resume()});
 cloud.restore().catch(()=>notify(t('登录失败'))).finally(()=>{
  if(chosen&&restoring&&!el.open&&!search.value)showLinked();
 });
}
})().catch(()=>{
 const link=document.getElementById('fallback');
 const u=new URL(location.href);link.href=u.href;
 const lang=u.searchParams.get('lang')||document.documentElement.lang;
 link.textContent=lang.startsWith('zh')?'素材库暂时无法加载，点击重试':lang==='en'?'Library unavailable. Tap to retry.':'មិនអាចផ្ទុកបណ្ណាល័យបានទេ។ ចុចដើម្បីព្យាយាមម្ដងទៀត។';
 link.onclick=event=>{event.preventDefault();location.reload()};
 link.hidden=false;
});
