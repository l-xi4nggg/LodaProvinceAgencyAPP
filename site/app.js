'use strict';
const $=id=>document.getElementById(id), UI=window.LodaUI, t=UI.t;
const originalMedia=catalog.media.filter(item=>!item.deleted).map(item=>{
 // Keep the unversioned key for gallery overrides and refresh both image sizes.
 const entry={...item,id:'static:'+item.url};
 if(item.assetVersion){
  const version='?v='+encodeURIComponent(item.assetVersion);
  entry.url+=version;
  if(entry.thumbnail)entry.thumbnail+=version;
 }
 if(item.hosted)entry.url=item.hosted;
 return entry;
});
// Preserve old anchors so copying a link still shares the original address.
if(typeof ImageHost!=='undefined')document.addEventListener('click',event=>{
 const link=event.target.closest?.('a[download]');
 if(!link||event.defaultPrevented||!ImageHost.handles(link))return;
 event.preventDefault();
 ImageHost.saveLink(link).catch(()=>alert({
  km:'មិនអាចទាញយករូបភាពបានទេ។ សូមព្យាយាមម្ដងទៀត។',
  en:'Could not download the image. Please try again.',
  zh:'图片下载失败，请重试。'
 }[UI.lang]));
});
const mediaViews={
 all:'all',posters:'Content Poster',covers:'Facebook Cover',videos:'Video',tutorials:'Video ការប្រើប្រាស់ APP LODA',
 captions:'Caption',profiles:'Agency Profile'
};
const categories=[mediaViews.posters,mediaViews.covers,mediaViews.videos,mediaViews.tutorials,mediaViews.captions,mediaViews.profiles];
let profileIndex=BranchData.profileIndex(catalog.branches);
const initialParams=new URLSearchParams(location.search);
const profileOrders=['default','asc','desc','name','km','zh','newest','oldest'];
const requestedOrder=initialParams.get('sort');
// Profile sort links created before the poster homepage had no view parameter.
const legacyProfileSort=!initialParams.has('group')&&profileOrders.includes(requestedOrder);
const initialView=initialParams.get('view')||(legacyProfileSort?'profiles':'posters');
if(initialView==='directory')location.replace(new URL('map/',location.href));
let view=initialView==='shared'?'shared':'library';
const sortLabels={
 km:{km:'បង្ហាញខ្មែរមុន',zh:'柬文版优先',en:'Khmer first'},
 zh:{km:'បង្ហាញភាសាចិនមុន',zh:'中文版优先',en:'Chinese first'},
 kmName:{km:'ឈ្មោះខ្មែរមុន',zh:'柬文名称优先',en:'Khmer names first'},
 zhName:{km:'ឈ្មោះចិនមុន',zh:'中文名称优先',en:'Chinese names first'},
 az:{km:'តាមកូដ A–Z',zh:'编号 A–Z',en:'Code A–Z'},
 za:{km:'តាមកូដ Z–A',zh:'编号 Z–A',en:'Code Z–A'},
 name:{km:'តាមឈ្មោះ A–Z',zh:'名称 A–Z',en:'Name A–Z'},
 title:{km:'តាមចំណងជើង A–Z',zh:'标题 A–Z',en:'Title A–Z'},
 newest:{km:'កាលបរិច្ឆេទ · ថ្មីមុន',zh:'上线日期 · 最新优先',en:'Date · Newest first'},
 oldest:{km:'កាលបរិច្ឆេទ · ចាស់មុន',zh:'上线日期 · 最早优先',en:'Date · Oldest first'}
};
const mediaOrders=['km','zh','az','za','newest','oldest'];
const posterOrders=['newest',...mediaOrders.filter(order=>order!=='newest')];
const ordersByCategory=new Map([
 [mediaViews.profiles,profileOrders],
 [mediaViews.posters,posterOrders],
 [mediaViews.covers,posterOrders],
 [mediaViews.videos,mediaOrders],
 [mediaViews.tutorials,['default',...mediaOrders]],
 [mediaViews.captions,['default','az','za','title','newest','oldest']],
 [mediaViews.all,['default',...mediaOrders]]
]);
const chosenOrders=new Map();
function currentOrder(){
 return chosenOrders.get(category)||ordersByCategory.get(category)[0];
}
function groupedByLanguage(){
 return group!=='all'&&(category===mediaViews.posters||category===mediaViews.videos);
}
function renderSort(){
 const profiles=category===mediaViews.profiles;
 const active=profiles?'profileSort':category===mediaViews.posters?'posterSort':'mediaSort';
 for(const id of ['profileSort','posterSort','mediaSort'])$(id).hidden=id!==active;
 const control=$(active),lang=UI.lang;
 const common={default:t('sortDefault'),asc:t('sortAsc'),desc:t('sortDesc')};
 const label={km:'តម្រៀប',zh:'排序',en:'Sort'}[lang];
 control.setAttribute('aria-label',profiles?t('sortProfiles'):label+' · '+t(category));
 const grouped=groupedByLanguage();
 const preferred=currentOrder()==='zh'?'zh':'km';
 const options=ordersByCategory.get(category).filter(value=>
  !grouped||!['km','zh'].includes(value)||value===preferred
 ).map(value=>{
  const key=profiles&&(value==='km'||value==='zh')?value+'Name':value;
  const label=grouped&&value===preferred?common.default:common[key]||sortLabels[key][lang];
  const option=el('option',label);
  option.value=value;
  return option;
 });
 control.replaceChildren(...options);
 control.value=currentOrder();
}
const posterTypeLabels={
 welcome:{km:'អតិថិជនថ្មី $5.50',en:'New users $5.50',zh:'新客 $5.50'},
 referral:{km:'ណែនាំមិត្ត',en:'Referrals',zh:'老推新'},
 fragile:{km:'ទំនិញងាយបែក',en:'Fragile',zh:'易碎品'},
 restricted:{km:'ទំនិញពិសេស',en:'Restricted goods',zh:'特殊品 / 敏感货'},
 guide:{km:'វិធានផ្ញើឥវ៉ាន់',en:'Packing rules',zh:'寄件规范'},
 payment:{km:'របៀបទូទាត់',en:'Payment guide',zh:'付款说明'},
 all:{km:'ទាំងអស់',en:'All',zh:'全部'},
 packages:{km:'កញ្ចប់សេវា',en:'Packages',zh:'套餐'},
 rates:{km:'តម្លៃធម្មតា',en:'Standard rates',zh:'常规报价'},
 cod:{km:'COD',en:'COD',zh:'COD'},
 branches:{km:'សាខា',en:'Branches',zh:'网点'},
 price:{km:'តម្លៃ',en:'Prices',zh:'价格'},
 air:{km:'ដឹកតាមអាកាស',en:'Air freight',zh:'空运'},
 deals:{km:'ដឹកជញ្ជូនឥតគិតថ្លៃ',en:'Free shipping',zh:'包邮'},
 highlights:{km:'ពាក្យគន្លឹះ',en:'Keywords',zh:'关键词'},
 local:{km:'ក្នុងស្រុក',en:'Local',zh:'本土'},
 shopping:{km:'ទិញអនឡាញ',en:'Shopping',zh:'网购'},
 live:{km:'ផ្សាយផ្ទាល់',en:'Live',zh:'直播'},
 ecommerce:{km:'ពាណិជ្ជកម្មអេឡិចត្រូនិក',en:'E-commerce',zh:'电商'},
 express:{km:'បញ្ញើរហ័ស',en:'Express',zh:'快递'},
 jkv:{km:'ជប៉ុន/កូរ៉េ/វៀតណាម',en:'JP/KR/VN',zh:'日韩越'},
 other:{km:'ផ្សេងៗ',en:'Other',zh:'其它'}
};
const emptyCommerce={
 km:'មិនទាន់មានផ្ទាំងផ្សាយពាណិជ្ជកម្មអេឡិចត្រូនិកទេ។',
 en:'No e-commerce posters yet.',
 zh:'暂无电商海报。'
};
const requestedGroup=initialParams.get('group');
const legacyGuide=initialView==='posters'&&requestedGroup==='E'&&initialParams.get('type')==='guide';
const legacyLive=initialView==='posters'&&requestedGroup==='S'&&initialParams.get('type')==='live';
const legacyDeals=initialView==='posters'&&requestedGroup==='D';
const legacyNotices=initialView==='posters'&&requestedGroup==='L'&&initialParams.get('type')==='notices';
// Old Shopping / Express > Chinese links lead to the matching Chinese service.
const legacyChinese=initialView==='posters'&&initialParams.get('type')==='zh'&&
 ['S','E'].includes(requestedGroup);
const initialGroup=legacyGuide?'policy':legacyLive?'commerce':legacyDeals?'S':legacyChinese?'zh':requestedGroup;
const groupedView=initialView==='posters'||initialView==='videos'||initialView==='all';
const requestedType=legacyGuide?'all':legacyDeals?'deals':legacyNotices?'other':
 legacyChinese?(requestedGroup==='S'?'shopping':'express'):initialParams.get('type');
function posterSelection(group,requested){
 const types=Collections.posterTypes(group);
 return types.includes(requested)?requested:group==='policy'?'all':types[0]||'all';
}
const pageSize=24;
let category=Object.hasOwn(mediaViews,initialView)?mediaViews[initialView]:
 initialView==='profile'?mediaViews.profiles:mediaViews.posters;
let group,selectedType;
function selectGroup(key,type){
 const posters=category===mediaViews.posters;
 group=key||((posters&&type)||category===mediaViews.videos?'L':'all');
 selectedType=posters?posterSelection(group,type):'all';
}
const validGroup=groupedView&&Collections.sections(category).includes(initialGroup);
selectGroup(validGroup?initialGroup:null,initialView==='posters'?requestedType:null);
let limit=pageSize,liveMedia=originalMedia,overrides={},frameLoaded=false;
// Preserve the other tabs on reload. For the active tab the URL is authoritative.
for(const [tab,order] of Object.entries(history.state?.libraryOrders||{})){
 if(tab!==category&&ordersByCategory.get(tab)?.includes(order))chosenOrders.set(tab,order);
}
if(ordersByCategory.get(category).includes(requestedOrder))chosenOrders.set(category,requestedOrder);
const norm=value=>String(value||'').normalize('NFC').replace(/[\s\u200b]+/g,'').toLowerCase();
function el(tag,text){const node=document.createElement(tag);if(text)node.textContent=text;return node;}
function link(label,url){const node=el('a',label);node.href=url;node.className='action';return node;}
function picture(url,name){const node=el('img');node.src=url;node.alt=name;node.loading='lazy';return node;}
function actionButton(text,handler){const node=el('button',text);node.type='button';node.onclick=handler;return node;}
function mediaURL(item){return new URL(item.url,location.href).href;}
const viewer=$('imageViewer'),pane=$('imagePane');
const imageLabels={
 km:{open:'មើលរូបភាពធំ',zoom:'ពង្រីក',fit:'បង្រួម',error:'មិនអាចផ្ទុករូបភាពបានទេ។',prev:'រូបភាពមុន',next:'រូបភាពបន្ទាប់'},
 en:{open:'Preview image',zoom:'Zoom in',fit:'Fit to screen',error:'Could not load the image.',prev:'Previous image',next:'Next image'},
 zh:{open:'查看大图',zoom:'放大',fit:'适应屏幕',error:'图片加载失败',prev:'上一张',next:'下一张'}
};
let activeImage,preview,swipeStart;
let filteredImages=[],imageSequence=[],imageIndex=-1;
function imageButton(item){
 const button=actionButton('',()=>{
  // Keep the current order even if the catalog refreshes behind the dialog.
  imageSequence=filteredImages;
  imageIndex=imageSequence.findIndex(row=>row.id===item.id);
  openImage(item);
 });
 button.className='image-preview';
 button.setAttribute('aria-haspopup','dialog');
 button.setAttribute('aria-label',imageLabels[UI.lang].open+' · '+item.name);
 button.append(picture(item.thumbnail||item.url,item.name));
 return button;
}
function labelViewer(){
 const labels=imageLabels[UI.lang],zoomed=pane.dataset.zoomed==='true';
 const prev=$('imagePrev'),next=$('imageNext'),position=$('imagePosition');
 prev.hidden=next.hidden=position.hidden=imageSequence.length<2;
 prev.disabled=imageIndex<=0;
 next.disabled=imageIndex>=imageSequence.length-1;
 prev.title=labels.prev;next.title=labels.next;
 prev.setAttribute('aria-label',labels.prev);
 next.setAttribute('aria-label',labels.next);
 position.textContent=(imageIndex+1)+' / '+imageSequence.length;
 $('zoomLabel').textContent=zoomed?labels.fit:labels.zoom;
 $('zoomPlus').style.display=zoomed?'none':'';
 $('downloadLabel').textContent=t('download');
 $('imageClose').setAttribute('aria-label',t('close'));
 $('imageTitle').textContent=Collections.title(activeImage,UI.lang);
 preview.alt=$('imageTitle').textContent;
 $('imageRetry').textContent=t('retry');
 $('imageStatus').textContent=!$('imageRetry').hidden?labels.error:t('loading');
}
function toggleImageZoom(event){
 if(!preview||preview.hidden)return;
 const zoom=pane.dataset.zoomed!=='true';
 const width=preview.clientWidth,height=preview.clientHeight;
 // Keep the part tapped on the poster in view. The toolbar zooms into the centre.
 const x=event.target===preview?event.offsetX:width/2;
 const y=event.target===preview?event.offsetY:height/2;
 pane.dataset.zoomed=String(zoom);
 preview.style.width=zoom?width*2+'px':'';
 pane.scrollLeft=zoom?2*x-pane.clientWidth/2:0;
 pane.scrollTop=zoom?2*y-pane.clientHeight/2:0;
 labelViewer();
}
function openImage(item){
 activeImage=item;
 swipeStart=null;
 const image=el('img');
 preview=image;
 image.hidden=true;
 image.draggable=false;
 image.onclick=toggleImageZoom;
 pane.dataset.zoomed='false';
 pane.scrollLeft=pane.scrollTop=0;
 pane.replaceChildren($('imageStatus'),$('imageRetry'),image);
 $('imageStatus').hidden=false;
 $('imageRetry').hidden=true;
 $('imageZoom').disabled=true;
 const download=$('imageDownload');
 download.dataset.mirror=item.mirror||'';
 download.hidden=!!item.previewOnly;
 if(item.previewOnly){
  download.removeAttribute('href');
  download.removeAttribute('download');
 }else{
  download.href=item.download||item.url;
  download.download=item.file;
 }
 labelViewer();
 image.onload=()=>{
  if(preview!==image)return;
  $('imageStatus').hidden=true;
  image.hidden=false;
  $('imageZoom').disabled=false;
 };
 image.onerror=()=>{
  if(preview!==image)return;
  $('imageRetry').hidden=false;
  labelViewer();
 };
 if(!viewer.open)viewer.showModal();
 image.src=item.url;
}
function stepImage(delta){
 const index=imageIndex+delta;
 if(!viewer.open||!imageSequence[index])return;
 // Keep keyboard navigation inside the dialog when the last arrow loses focus.
 if((index===0&&document.activeElement===$('imagePrev'))||
    (index===imageSequence.length-1&&document.activeElement===$('imageNext')))pane.focus({preventScroll:true});
 imageIndex=index;
 openImage(imageSequence[index]);
}
$('imagePrev').onclick=()=>stepImage(-1);
$('imageNext').onclick=()=>stepImage(1);
viewer.onkeydown=event=>{
 if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
 if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
 event.preventDefault();
 stepImage(event.key==='ArrowLeft'?-1:1);
};
// In zoom mode let the browser pan the enlarged poster in both directions.
pane.ontouchstart=event=>{
 swipeStart=event.touches.length===1&&pane.dataset.zoomed==='false'?event.touches[0]:null;
};
pane.ontouchcancel=()=>{swipeStart=null;};
pane.ontouchend=event=>{
 const start=swipeStart;
 swipeStart=null;
 if(!start||event.touches.length||pane.dataset.zoomed==='true')return;
 const end=event.changedTouches[0];
 const dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
 if(Math.abs(dx)<44||Math.abs(dx)<1.4*Math.abs(dy))return;
 if(event.cancelable)event.preventDefault();
 stepImage(dx<0?1:-1);
};
$('imageClose').onclick=()=>viewer.close();
$('imageRetry').onclick=()=>openImage(activeImage);
$('imageZoom').onclick=toggleImageZoom;
viewer.onclick=event=>{if(event.target===viewer)viewer.close();};
viewer.onclose=()=>{
 if(viewer.open)return;
 preview?.remove();
 preview=activeImage=null;
 imageSequence=[];imageIndex=-1;swipeStart=null;
};
async function share(name,url,text){try{if(navigator.share)await navigator.share({title:name,url,text});else{await navigator.clipboard.writeText(url);$('status').textContent=t('copied');}}catch(error){if(error.name!=='AbortError')prompt(t('share'),url);}}
function card(item){
 const box=el('article');
 item={...item,name:Collections.title(item,UI.lang)};
 if(item.video)box.classList.add('video-card');
  if(item.video&&item.preview){const frame=el('iframe');frame.src=item.preview;frame.title=item.name;frame.loading='lazy';frame.allowFullscreen=true;box.append(frame);}
  else if(item.video){const video=el('video');video.src=item.url;video.controls=true;video.preload='none';video.playsInline=true;if(item.poster)video.poster=item.poster;box.append(video);}else box.append(imageButton(item));
  box.append(el('h2',item.name));
  if(item.category===mediaViews.profiles){
    const branches=BranchData.warehouses(profileIndex,item);
    for(const b of branches.length?branches:[{}]){
      const info=el('div');info.className='warehouse-info';info.lang='km';
      info.append(el('div','ឈ្មោះឃ្លាំង៖ '+(b.name||'—')),el('div','កូដឃ្លាំង៖ '+(b.code||'—')));
      box.append(info);
    }
  }
  const actions=el('div');actions.className='media-actions';
  const text=item.video&&item.code&&item.id?.startsWith('static:')?PostCopy.forItem({
    type:item.category===mediaViews.videos?'video':'guide',lang:Collections.languageOf(item),
    km:item.km,en:item.en,title:item.zh,copy:item.copy
  }):'';
  const download=link('↓ '+t('download'),item.download||item.url);download.download=item.file;
  if(item.mirror)download.dataset.mirror=item.mirror;
  actions.append(download,actionButton(t('share'),()=>share(item.name,mediaURL(item),text||undefined)));
  if(text){
    const read=actionButton(captionLabels[UI.lang].view,()=>readCaption({...item,text}));
    read.setAttribute('aria-haspopup','dialog');
    actions.append(read);
  }
  box.append(actions);
 return box;
}
const captionLabels={
 km:{
  heading:'អត្ថបទសម្រាប់ផុស',intro:'អានអត្ថបទពេញ ឬចម្លងអត្ថបទទាំងមូលដើម្បីផុស។',
  search:'ស្វែងរកតាមកូដ ឬពាក្យក្នុងអត្ថបទ…',read:'អានបន្ថែម',view:'មើលអត្ថបទ',close:'បិទ',
  copy:'ចម្លងអត្ថបទ',copied:'បានចម្លង',manual:'សូមចម្លងអត្ថបទដែលបានជ្រើសរើសដោយដៃ។'
 },
 en:{
  heading:'Post captions',intro:'Read a caption or copy the full text to use in your post.',
  search:'Search by code or caption text…',read:'Read more',view:'View caption',close:'Close',
  copy:'Copy caption',copied:'Copied',manual:'Copy the selected text manually.'
 },
 zh:{
  heading:'发布文案',intro:'查看完整文案，或一键复制原文用于发布。',
  search:'搜索文案编号、标题或正文…',read:'阅读全文',view:'查看文案',close:'关闭',
  copy:'复制文案',copied:'已复制',manual:'请手动复制已选中的文案。'
 }
};
const reader=$('captionReader');
let activeCaption;
$('captionClose').onclick=()=>reader.close();
function readCaption(item){
 activeCaption=item;
 const labels=captionLabels[UI.lang];
 $('captionTitle').textContent=item.code+' · '+Collections.translatedName(item,UI.lang);
 $('captionClose').setAttribute('aria-label',labels.close);
 $('captionBody').lang=item.artworkLang||'km';
 $('captionBody').textContent=item.text;
 $('captionHelp').textContent='';
 const button=$('captionCopy');
 clearTimeout(button.copyTimer);
 button.textContent=labels.copy;
 button.onclick=()=>copyCaption(item,button);
 if(!reader.open)reader.showModal();
 $('captionBody').scrollTop=0;
}
async function copyCaption(item,button){
 const labels=captionLabels[UI.lang];
 const inReader=button===$('captionCopy');
 const current=()=>inReader?reader.open&&$('captionBody').textContent===item.text:button.isConnected&&!reader.open;
 try{
  await navigator.clipboard.writeText(item.text);
 }catch{
  if(!current())return;
  // Leave the entire post selectable on browsers that restrict clipboard access.
  readCaption(item);
  $('captionBody').focus();
  window.getSelection().selectAllChildren($('captionBody'));
  $('captionHelp').textContent=labels.manual;
  return;
 }
 if(!current())return;
 if(inReader)$('captionHelp').textContent='';
 button.textContent='✓ '+labels.copied;
 clearTimeout(button.copyTimer);
 button.copyTimer=setTimeout(()=>{button.textContent=captionLabels[UI.lang].copy;},2000);
}
function captionCard(item){
 const labels=captionLabels[UI.lang],box=el('article');
 const heading=el('h2');
 heading.append(el('span',item.code),el('span',Collections.translatedName(item,UI.lang)));
 const preview=el('p',item.text);
 preview.lang='km';
 const actions=el('div');
 actions.className='caption-actions';
 const read=actionButton(labels.read,()=>readCaption(item));
 read.setAttribute('aria-haspopup','dialog');
 const copy=actionButton(labels.copy,()=>copyCaption(item,copy));
 copy.className='primary caption-copy';
 copy.setAttribute('aria-live','polite');
 actions.append(read,copy);
 box.append(heading,preview,actions);
 return box;
}
function findCaptions(query){
 return PostCopy.captions(captionLibrary).filter(item=>[item.code,item.km,item.en,Collections.translatedName(item,'zh'),item.text].some(s=>norm(s).includes(query)));
}
const backTop=$('backTop');
function toggleBackTop(){backTop.hidden=window.scrollY<Math.min(400,window.innerHeight/2);}
window.addEventListener('scroll',toggleBackTop,{passive:true});
window.addEventListener('pageshow',toggleBackTop);
backTop.onclick=()=>{
 document.querySelector('.brand').focus({preventScroll:true});
 window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
};
let moreObserver;
function renderResults(items,makeCard){
 const results=$('results'),more=$('more');
 moreObserver?.disconnect();
 moreObserver=null;
 results.replaceChildren(...items.slice(0,limit).map(makeCard));
 more.hidden=limit>=items.length;
 function loadMore(){
  if(more.hidden||view!=='library')return;
  // Append in place so existing players and keyboard focus survive pagination.
  results.append(...items.slice(limit,limit+pageSize).map(makeCard));
  limit+=pageSize;
  more.hidden=limit>=items.length;
  // A fast scroll can keep the end marker in view across consecutive frames.
  // Observe its new position even when it never crossed the threshold.
  moreObserver?.disconnect();
  if(!more.hidden)moreObserver?.observe(more);
 }
 more.onclick=loadMore;
 if(more.hidden||view!=='library'||!window.IntersectionObserver)return;
 const observer=new window.IntersectionObserver(entries=>{
  // Ignore notifications queued before a search, filter or sort change.
  if(observer===moreObserver&&entries[entries.length-1].isIntersecting)loadMore();
 },{rootMargin:'0px 0px 400px 0px'});
 moreObserver=observer;
 observer.observe(more);
}
function updateLibraryURL(){
 const url=new URL(location.href);
 const param=Object.keys(mediaViews).find(k=>mediaViews[k]===category);
 url.searchParams.set('view',param);
 if(Collections.sections(category).includes(group)&&(category!==mediaViews.all||group!=='all'))url.searchParams.set('group',group);else url.searchParams.delete('group');
 if(category===mediaViews.posters&&Collections.posterTypes(group).length)url.searchParams.set('type',selectedType);else url.searchParams.delete('type');
 if(currentOrder()!==ordersByCategory.get(category)[0]||(category===mediaViews.posters&&chosenOrders.has(category)))url.searchParams.set('sort',currentOrder());else url.searchParams.delete('sort');
 history.replaceState({...history.state,libraryOrders:Object.fromEntries(chosenOrders)},'',url);
}
for(const key of Object.keys(posterTypeLabels)){
 $('local-'+key).onclick=()=>{
  selectGroup(group,key);limit=pageSize;updateLibraryURL();render();
 };
}
function filterPosters(items){
 const panel=$('localTypes');
 const types=Collections.posterTypes(group);
 panel.hidden=view!=='library'||category!==mediaViews.posters||!types.length;
 if(panel.hidden)return items;
 panel.dataset.group=group;
 const name=Collections.label(group,category,UI.lang);
 panel.setAttribute('aria-label',group==='L'?t('posterTypes'):group==='zh'?name:name+' · '+t(category));
 const buckets=new Map(types.map(key=>[key,key==='all'?items:[]]));
 for(const item of items){
  for(const type of Collections.itemTypes(item,group)){
   const bucket=type!=='all'&&buckets.has(type)?type:'other';
   buckets.get(bucket)?.push(item);
  }
 }
 for(const [key,labels] of Object.entries(posterTypeLabels)){
  const id='local-'+key;
  $(id).hidden=!buckets.has(key);
  if($(id).hidden)continue;
  $(id+'-label').textContent=labels[UI.lang];
  $(id+'-count').textContent=String(buckets.get(key).length);
  $(id).setAttribute('aria-pressed',String(key===selectedType));
 }
 return buckets.get(selectedType);
}
function renderTopics(){
 const active=group;
 const topics=Collections.sections(category).filter(key=>
  category!==mediaViews.videos||key!=='P'||group==='P'||Collections.select(liveMedia,category,'P','').length
 );
 $('topics').hidden=!topics.length;
 $('topics').dataset.view=category===mediaViews.videos?'videos':category===mediaViews.posters?'posters':'';
 $('topics').replaceChildren(...topics.map(key=>{
   const button=actionButton(Collections.label(key,category,UI.lang),()=>{
    selectGroup(key);
    limit=pageSize;updateLibraryURL();render();
   });
   button.setAttribute('aria-pressed',String(active===key));
   button.dataset.group=key;
   return button;
 }));
}
// Both the catalogue and the download picker use the same filters and sort order.
function libraryItems(tab,key,query){
 const order=chosenOrders.get(tab)||ordersByCategory.get(tab)[0];
 if(tab===mediaViews.captions)return findCaptions(query);
 if(tab===mediaViews.profiles){
  const profiles=liveMedia.filter(item=>!item.deleted&&item.category===tab);
  return BranchData.sortProfiles(BranchData.profileResults(profiles,profileIndex,query),profileIndex,order);
 }
 const rows=Collections.select(liveMedia,tab,key,query);
 if(tab===mediaViews.tutorials&&order==='default')rows.sort((a,b)=>Number(b.pinnedTutorial===true)-Number(a.pinnedTutorial===true));
 return rows;
}
const batch=window.LodaBatch?.init({
 UI,mediaViews,categories,posterTypeLabels,captionLabels,
 current:()=>({category,group:group,type:selectedType,query:$('query').value}),
 rows:(tab,key,search)=>Collections.sortMedia(libraryItems(tab,key,norm(search)),chosenOrders.get(tab)||ordersByCategory.get(tab)[0],UI.lang),
 warehouses:item=>BranchData.warehouses(profileIndex,item)
});
// A set is one post with ordered pictures, separate from the ordinary media picker.
const postSets=window.LodaFacebook?.({
 sortLabels,
 onEnter(){
  category=mediaViews.posters;selectGroup();limit=pageSize;$('query').value='';
  render();
 },
 openPhotos(title,files,index,previewOnly=false){
  imageSequence=files.map(f=>({name:title,url:f.url,mirror:f.mirror,file:f.name,previewOnly}));
  imageIndex=index;
  openImage(imageSequence[index]);
 }
});

function render(){
 backTop.title=t('backTop');
 backTop.setAttribute('aria-label',backTop.title);
 $('freight').textContent=t('freight');
 $('branchSearch').textContent=t('branchSearch');
 const shared=view==='shared',captions=category===mediaViews.captions;
 const next=new URL(location.href);
 if(shared||['shared','directory','admin'].includes(next.searchParams.get('view')))next.search='';
 next.searchParams.set('version','v2');
 next.searchParams.set('lang',UI.lang);
 next.searchParams.set('theme',UI.theme);
 $('openV2').href=next.href;
 document.title=UI.lang==='zh'?'LODA · 外省代理':'LODA · Province Agency';
 for(const key of ['library','community'])$(key).setAttribute('aria-pressed',String(view===(key==='community'?'shared':key)));
 $('heading').textContent=shared?t('communityTitle'):captions?captionLabels[UI.lang].heading:t('libraryTitle');
 $('intro').textContent=shared?t('communityIntro'):captions?captionLabels[UI.lang].intro:t('libraryIntro');
 $('browseControls').hidden=shared;$('shared').hidden=!shared;$('mediaLayout').hidden=shared;
 $('syncStatus').hidden=captions;
 $('query').placeholder=captions?captionLabels[UI.lang].search:category===mediaViews.profiles?t('searchProfile'):t('searchMedia');
 $('query').setAttribute('aria-label',$('query').placeholder);
 renderSort();
 $('filters').replaceChildren(...categories.map(key=>{const node=actionButton(t(key),()=>{
   postSets?.leave();
   category=key;selectGroup();limit=pageSize;$('query').value='';
   updateLibraryURL();render();
 });node.setAttribute('aria-pressed',String(category===key));return node;}));
 if(postSets?.mount()){
  moreObserver?.disconnect();
  moreObserver=null;
  $('more').hidden=true;
  $('mediaLayout').hidden=true;
  $('results').replaceChildren();
  filteredImages=[];
  return;
 }
 renderTopics();
 const query=norm($('query').value);
 const rows=libraryItems(category,group,query);
 const items=Collections.sortMedia(filterPosters(rows),currentOrder(),UI.lang);
 // Navigate the complete filtered set, including cards not yet rendered.
 filteredImages=captions?[]:items.filter(item=>!item.video);
 $('results').classList.toggle('caption-list',captions);
 renderResults(items,captions?captionCard:card);
 $('status').textContent=items.length+' '+t('results');$('empty').hidden=!!items.length;
 if(items.length&&currentOrder()==='zh'&&category!==mediaViews.profiles&&
    !groupedByLanguage()&&!items.some(m=>Collections.languageOf(m)==='zh')){
  const message={
   km:'មិនមានកំណែភាសាចិនក្នុងលទ្ធផលនេះទេ។ លទ្ធផលទាំងអស់នៅតែបង្ហាញ។',
   zh:'当前结果暂无中文版，仍显示全部匹配素材。',
   en:'No Chinese versions here. All matching items are shown.'
  };
  $('status').textContent+=' · '+message[UI.lang];
 }
 $('empty').textContent=selectedType==='ecommerce'&&!query?emptyCommerce[UI.lang]:t('noResults');
 if(shared&&sharedGalleryURL){
  const url=new URL(sharedGalleryURL);
  url.searchParams.set('lang',UI.lang);url.searchParams.set('theme',UI.theme);
  $('openShared').href=url.href;
  $('sharedFrame').title=t('shared');
  if(!frameLoaded){url.searchParams.set('embed','1');$('sharedFrame').src=url.href;frameLoaded=true;}
 }
}
function changeView(value){
 if(postSets?.active){postSets.leave();updateLibraryURL();}
 if(view==='shared'&&value==='library')updateLibraryURL();
 view=value;limit=pageSize;$('query').value='';render();trackVisit(value==='shared'?'gallery':value);
}
for(const id of ['profileSort','posterSort','mediaSort']){
 const control=$(id);
 control.onchange=()=>{
  if(!ordersByCategory.get(category).includes(control.value))return;
  chosenOrders.set(category,control.value);
  limit=pageSize;updateLibraryURL();render();
 };
}
$('library').onclick=()=>changeView('library');$('community').onclick=()=>changeView('shared');$('query').oninput=()=>{limit=pageSize;render();};
function syncEmbeddedPreferences(){if(!frameLoaded)return;const data={type:'loda:preferences',lang:UI.lang,theme:UI.theme};function send(frame,depth){if(depth>3)return;try{frame.postMessage(data,'*');for(let i=0;i<frame.frames.length;i++)send(frame.frames[i],depth+1);}catch(_){}}send($('sharedFrame').contentWindow,0);}
$('sharedFrame').onload=syncEmbeddedPreferences;
window.addEventListener('loda:preferences',()=>{
 render();renderSyncStatus();syncEmbeddedPreferences();batch?.refresh();
 if(viewer.open&&activeImage)labelViewer();
 if(reader.open&&activeCaption){
  const offset=$('captionBody').scrollTop;
  readCaption(activeCaption);
  $('captionBody').scrollTop=offset;
 }
});
let request='',timer,remoteMedia=[],script,generation=0,syncState='';
function renderSyncStatus(){
 const status=$('syncStatus');
 if(syncState==='error'){
  status.replaceChildren(el('span',t('syncError')+' '),actionButton(t('retry'),()=>{
   remoteMedia=[];
   syncState='loading';
   renderSyncStatus();
   requestUpdates();
  }));
 }else status.textContent=syncState==='loading'?t('loading'):'';
}
function videoResults(){
 return JSON.stringify(Collections.select(liveMedia,category,group,$('query').value));
}
function applySnapshot(snapshot){
 // A late catalog response must not recreate an unchanged video player mid-playback.
 const videos=category===mediaViews.videos||category===mediaViews.tutorials;
 const previous=videos&&videoResults();
 if(snapshot.branchOverrides)profileIndex=BranchData.profileIndex(catalog.branches,snapshot.branchOverrides);
 overrides=snapshot.overrides||{};
 const known=new Set(remoteMedia.map(item=>item.id));remoteMedia.push(...(snapshot.items||[]).filter(item=>!known.has(item.id)));liveMedia=[...originalMedia.map(item=>({...item,...overrides[item.id]})),...remoteMedia];
 if(category!==mediaViews.captions&&(!videos||previous!==videoResults()))render();
 else if(category===mediaViews.videos)renderTopics();
 batch?.refresh();
}
function requestUpdates(page=''){
 if(!sharedGalleryURL)return;request=Date.now()+'-'+(++generation);const url=new URL(sharedGalleryURL);url.searchParams.set('mode','catalog');url.searchParams.set('request',request);if(page)url.searchParams.set('page',page);
 // The public catalog redirects to Google content storage and needs no account cookies.
 script?.remove();script=el('script');script.crossOrigin='anonymous';script.src=url.href;
 const fail=()=>{clearTimeout(timer);script?.remove();syncState='error';renderSyncStatus();};
 script.onerror=fail;timer=setTimeout(fail,30000);document.body.append(script);
}
window.lodaCatalogUpdates=snapshot=>{
 if(snapshot.request!==request)return;
 clearTimeout(timer);script?.remove();applySnapshot(snapshot);
 syncState=snapshot.next?'loading':'';
 renderSyncStatus();
 if(snapshot.next)requestUpdates(snapshot.next);
};
function trackVisit(page){try{let session=sessionStorage.getItem('loda:visit');if(!session){session=crypto.randomUUID();sessionStorage.setItem('loda:visit',session);}const url=new URL(sharedGalleryURL);url.searchParams.set('mode','visit');url.searchParams.set('session',session);url.searchParams.set('event',crypto.randomUUID());url.searchParams.set('page',page);const beacon=el('script');beacon.src=url.href;beacon.onload=beacon.onerror=()=>beacon.remove();document.body.append(beacon);}catch(_){} }
if(legacyGuide||legacyDeals||legacyNotices||legacyChinese||legacyLive)updateLibraryURL();
render();requestUpdates();trackVisit(view==='shared'?'gallery':view);
