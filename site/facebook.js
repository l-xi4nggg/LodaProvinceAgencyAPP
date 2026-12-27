'use strict';
window.LodaFacebook = function initFacebook({onEnter,openPhotos,sortLabels}){
const ui=window.LodaUI;
const dict={
 saveSet:['ទាញយកជាក្រុម','Download set','下载整组'],
 images:['រូបភាពដាច់ដោយឡែក','Individual images','逐张下载'],
 one:['ទាញយករូបភាព','Download image','下载图片'],
 requesting:['កំពុងស្នើសុំទាញយក','Requesting image','正在请求下载'],
 sent:['បានស្នើសុំទាញយករូបនីមួយៗហើយ។','Requested each image separately.','已逐张发起下载。'],
 manualDownload:['ប្រសិនបើកម្មវិធីរុករកសួរ សូមអនុញ្ញាតឱ្យទាញយកឯកសារច្រើន។ ចុចរូបខាងលើដើម្បីទាញយករូបដែលខ្វះ។','Allow multiple downloads if prompted. Tap any missing image above to save it individually.','如浏览器提示，请允许下载多个文件。少了哪张，点上面的图片即可单独保存。'],
 order:['បង្ហោះរូបតាមលំដាប់លេខ រួចពិនិត្យមើលប្លង់មុនពេលផុស។','Upload in numbered order and check the layout before posting.','按编号顺序上传，发帖前确认排版。'],

 sort:['តម្រៀប','Sort','排序'],
 tab:['រូបជាក្រុម Facebook','Facebook sets','Facebook 组图'],
 all:['ទាំងអស់','All','全部'],
 trio:['៣ រូប','3 photos','三图'],
 five:['៥ រូប','5 photos','五图'],
 km:['ខ្មែរ','Khmer','柬文'],zh:['ចិន','Chinese','中文'],
 languages:['ភាសារូបភាព','Artwork language','海报语言'],services:['សេវាកម្ម','Business','业务'],
 local:['ក្នុងស្រុក','Local','本土'],shopping:['ទិញអនឡាញ','Shopping','网购'],express:['បញ្ញើរហ័ស','Express','快递'],
 live:['ផ្សាយផ្ទាល់','Live','直播'],ecommerce:['ពាណិជ្ជកម្មអេឡិចត្រូនិក','E-commerce','电商'],
 policy:['គោលការណ៍','Policies','政策'],
 policies:['ប្រភេទគោលការណ៍','Policy topics','政策主题'],
 welcome:['អតិថិជនថ្មី $5.50','New users $5.50','新客 $5.50'],
 referral:['ណែនាំមិត្ត','Referrals','老推新'],
 fragile:['ទំនិញងាយបែក','Fragile','易碎品'],
 restricted:['ទំនិញពិសេស','Restricted goods','特殊品 / 敏感货'],
 guide:['វិធានផ្ញើឥវ៉ាន់','Shipping guidelines','寄件规范'],
 chineseCopy:['អត្ថបទភាសាចិន','Chinese caption','中文帖文'],
 quad:['៤ រូប','4 photos','四图'],
 topic:['គ្រប់ប្រធានបទ','All topics','全部主题'],
 branches:['សាខាជិតខ្ញុំ','Local branches','附近网点'],
 shops:['សម្រាប់អាជីវករ','For sellers','商家推广'],
 rates:['តម្លៃធម្មតា','Standard rates','常规报价'],
 plans:['កញ្ចប់សេវា','Parcel plans','套餐'],
 cod:['COD','COD','COD'],
 people:['បុគ្គលិកសាខា','At the counter','门店人物'],
 life:['ជីវិតប្រចាំថ្ងៃ','Everyday life','日常生活'],
 tips:['គន្លឹះផ្ញើទំនិញ','Shipping tips','寄件技巧'],
 check:['សូមផ្ទៀងផ្ទាត់មុខសាខា និងលេខទូរស័ព្ទមុនពេលផុស។','Check the storefront and phone number before posting.','发帖前请核对门店近况和招牌电话。'],
 clear:['សម្អាតតម្រង','Clear filters','清除筛选'],
 post:['អត្ថបទសម្រាប់ផុស','Post caption','柬文帖文'],
 copy:['ចម្លងអត្ថបទ','Copy caption','复制文案'],
 copied:['បានចម្លង','Copied','已复制'],
 fixed:['រូបផ្គុំ','Collage preview','拼图预览'],
 parts:['រូបដាច់ដោយឡែក','Individual photos','分图发帖'],
 see:['មើលរូប','Preview','查看大图'],
 fixedHint:['មើលប្លង់មុនពេលបង្ហោះរូបនីមួយៗ។','Preview the layout before posting the individual images.','发帖前可在这里预览分图的排列效果。'],
 search:['ស្វែងរកកូដ ឬអត្ថបទ…','Search posts…','搜编号、标题或文案…'],
 layout:['ទម្រង់រូបភាព','Layout','版式'],
 manual:['សូមជ្រើសរើស និងចម្លងអត្ថបទ','Select and copy the text','请选中原文复制'],
};
const t=k=>dict[k][{km:0,en:1,zh:2}[ui.lang]];
const icon=(k)=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+({
 download:'<path d="M12 3v12M7 10l5 5 5-5M4 15v5h16v-5"/>',
 copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h10a1 1 0 0 1 1 1v1"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 expand:'<path d="M14 4h6v6M10 20H4v-6m16-10-7 7m-9 9 7-7"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 ok:'<path d="m4 12 5 5L20 6"/>'
})[k]+'</svg>';
function node(tag,cl='',str=''){
 const n=document.createElement(tag); if(cl)n.className=cl;if(str)n.textContent=str;return n;
}
function button(text,fn,cl='',sym){
 const b=node('button',cl);b.type='button';if(sym)b.innerHTML=icon(sym);if(text)b.append(node('span','',text));b.onclick=fn;return b
}
function pic(file,alt='',full=false){
 const img=node('img');img.alt=alt;img.loading='lazy';img.src=full?file.url:file.thumbnail;return img;
}
const $f=id=>document.getElementById(id);
const fb=$f('fb');
const modal=$f('fbDetail');
const picker=$f('fbDownloads');
const params=new URL(location.href).searchParams;
const items=window.LodaPhotoSets;
for(const item of items)for(const file of [...item.images,item.fixed]){
 if(file?.hosted)file.url=file.hosted;
}
const sizes=['3','4','5','all'], languages=['km','zh','all'], services=['local','shopping','express','live','ecommerce','policy','all'], topics=['all','branches','shops','rates','plans','cod','people','life','tips'];
const policyTopics=['welcome','referral','fragile','restricted','guide','all'];
const policyTerms={
 welcome:'新客 新注册 新人 运费券 new customer coupon អ្នកថ្មី',
 referral:'邀请好友 推荐好友 推荐奖励 refer a friend ណែនាំមិត្តភក្តិ',
 fragile:'易碎物品 fragile goods',
 restricted:'敏感货 特殊品 特殊货 禁运品 restricted goods',
 guide:'寄件须知 packaging rules ការវេចខ្ចប់'
};
// Combined offers match both topics without duplicating the post or its files.
const hasTopic=(item,key)=>key==='all'||item.topic===key||item.policyTopics?.includes(key);
const topicLabel=item=>item.policyTopics?item.policyTopics.map(t).join(' / '):t(item.topic);
let active=params.get('fb')==='sets'&&['posters',null].includes(params.get('view'));
let filter=sizes.includes(params.get('layout'))?params.get('layout'):'all';
let lang=languages.includes(params.get('fbLang'))?params.get('fbLang'):filter==='5'?'zh':'km';
const orders=['newest','oldest','az','za','title'];
const availableOrders=()=>lang==='all'?[...orders,'km','zh']:orders;
let order=availableOrders().includes(params.get('fbSort'))?params.get('fbSort'):'newest';
const inLanguage=i=>lang==='all'||i.artworkLang===lang;
// Check the catalog, so typing in search never hides the selected service.
const visibleServices=()=>services.filter(k=>
 !['live','ecommerce'].includes(k)||items.some(i=>i.business===k&&inLanguage(i))
);
let service=visibleServices().includes(params.get('fbService'))?params.get('fbService'):'all';
const initialTopics=service==='policy'?policyTopics:topics;
let topic=initialTopics.includes(params.get('fbTopic'))?params.get('fbTopic'):'all';
let q='',lastLanguage,currentPost,mode;
function updateURL(){
 const url=new URL(location.href),key=url.searchParams;
 if(active){
  key.set('view','posters');
  key.set('fb','sets');
  key.set('fbLang',lang);
  if(order==='newest')key.delete('fbSort');else key.set('fbSort',order);
  if(service==='all')key.delete('fbService');else key.set('fbService',service);
  for(const k of ['group','type','sort'])key.delete(k);
  if(filter==='all')key.delete('layout');else key.set('layout',filter);
  if(topic==='all')key.delete('fbTopic');else key.set('fbTopic',topic);
 }else{
  for(const k of ['fb','layout','fbTopic','fbLang','fbService','fbSort'])key.delete(k);
 }
 history.replaceState(history.state,'',url);
}
function leave(){
 if(!active)return;
 active=false;updateURL();
}
function mount(){
 const entry=button(t('tab'),()=>{
  active=true;filter=topic=service='all';lang='km';q='';lastLanguage=null;
  updateURL();onEnter();
  $f('fbEntry').focus({preventScroll:true});
 });
 entry.id='fbEntry';
 entry.setAttribute('aria-pressed',String(active));
 entry.setAttribute('aria-controls','fb');
 const tabs=$f('filters');
 tabs.children[0].after(entry);
 document.body.classList.toggle('fb-active',active);
 fb.hidden=!active;
 if(!active){lastLanguage=null;return false}
 for(const n of tabs.children)if(n!==entry)n.setAttribute('aria-pressed','false');
 if(lastLanguage!==ui.lang){
  lastLanguage=ui.lang;
  renderPage();
  if(modal.open)details(currentPost,mode);
 }
 return true;
}
const toast=node('div','fb-toast');
toast.setAttribute('role','status');
function notice(str){
 (modal.open?modal:document.body).append(toast);
 toast.textContent=str;toast.hidden=false;
 clearTimeout(notice.timer);notice.timer=setTimeout(()=>toast.hidden=true,2400);
}
const layout=i=>t(({3:'trio',4:'quad',5:'five'})[i.images.length]);
const clean=s=>String(s||'').normalize().replaceAll('េី','ើ').toLowerCase().replace(/[\s\u200b-\u200d_-]+/g,'');
const inSize=(i,n)=>n==='all'||String(i.images.length)===n;
function renderPage(){
 if(!availableOrders().includes(order))order='newest';
 updateURL();
 const heading=node('div','fb-heading-row');
 const sort=node('select');sort.id='fbSort';
 sort.setAttribute('aria-label',t('sort')+' · '+t('tab'));
 for(const key of availableOrders()){
  const option=node('option','',sortLabels[key][ui.lang]);
  option.value=key;sort.append(option);
 }
 sort.value=order;
 sort.onchange=()=>{order=sort.value;updateURL();showResults()};
 heading.append(node('h1','fb-heading',t('tab')),sort);

 const bar=node('div','fb-bar'),formats=node('div','fb-segment');
 formats.setAttribute('role','group');formats.setAttribute('aria-label',t('layout'));
 for(const k of sizes){
  const b=button(t(k==='3'?'trio':k==='4'?'quad':k==='5'?'five':'all'),()=>{
    filter=k;updateURL();showResults()
  });
  b.dataset.format=k;
  if(k!=='all'){
   const shape=node('span','layout-icon icon-'+k);shape.setAttribute('aria-hidden','true');
   for(let j=0;j<Number(k);j++)shape.append(node('i'));b.prepend(shape);
  }
  b.append(node('small'));formats.append(b);
 }

 function options(keys,label,current,change){
  const row=node('div','fb-options '+label);
  row.setAttribute('role','group');row.setAttribute('aria-label',t(label));
  for(const k of keys){
   const b=button(t(k),()=>{change(k);filter='all';renderPage()});
   b.dataset[label]=k;b.setAttribute('aria-pressed',String(k===current));b.append(node('small'));row.append(b);
  }
  return row;
 }
 const langs=options(languages,'languages',lang,k=>{lang=k;topic='all';if(service!=='policy')service='all'});
 const business=options(visibleServices(),'services',service,k=>{service=k;topic='all'});
 const srch=node('div','fb-search');srch.innerHTML=icon('search');
 const query=node('input');query.type='search';query.placeholder=t('search');query.setAttribute('aria-label',t('search'));query.value=q;
 query.oninput=()=>{q=query.value;showResults()};srch.append(query);
 bar.append(langs,srch,business);
 if(service==='policy'){
  bar.append(options(policyTopics,'policies',topic,k=>{topic=k}));
 }else if(topic!=='all')bar.append(button(t(topic)+' ×',()=>{topic='all';renderPage()}));
 bar.append(formats);
 const list=node('div','fb-cards');list.id='fbList';
 fb.replaceChildren(heading,bar,list);
 showResults();
}
function showResults(){
 const list=$f('fbList'),search=clean(q);
 const found=search?items.filter(i=>{
  const words=[i.id,i.alias,i.branch,i.place,i.branchName,i.km,i.zh,i.en,PostCopy.clean(i.copy),...dict[i.topic],...dict[i.business]];
  for(const k of i.policyTopics||[])words.push(...dict[k],policyTerms[k]);
  return words.some(s=>clean(s).includes(search));
 }):items;
 const count=(attr,rows,matchesKey)=>{
  for(const b of fb.querySelectorAll('[data-'+attr+']')){
   const k=b.dataset[attr],num=rows.filter(i=>k==='all'||matchesKey(i,k)).length;
   b.querySelector('small').textContent=num;
   b.disabled=!num&&k!=='all'&&!search&&b.getAttribute('aria-pressed')!=='true';
  }
 };
 count('languages',found,(i,k)=>i.artworkLang===k);
 const inLang=found.filter(inLanguage);
 count('services',inLang,(i,k)=>i.business===k);
 const valid=inLang.filter(i=>service==='all'||i.business===service);
 if(service==='policy')count('policies',valid,hasTopic);
 const sub=valid.filter(i=>hasTopic(i,topic));
 for(const b of fb.querySelectorAll('[data-format]')){
  const num=sub.filter(i=>inSize(i,b.dataset.format)).length;
  b.querySelector('small').textContent=num;b.setAttribute('aria-pressed',String(filter===b.dataset.format));
  b.disabled=num===0&&filter!==b.dataset.format;
 }

 const matches=sub.filter(i=>inSize(i,filter));
 const sorted=Collections.sortMedia(matches,order,ui.lang);
 list.replaceChildren(...sorted.map(postCard));
 if(!matches.length){
   const empty=node('div','fb-empty');empty.append(node('p','',ui.t('noResults')),button(t('clear'),()=>{filter=topic=service='all';lang='km';q='';renderPage()}));list.append(empty);
 }
}
function copyButton(item){
 const b=button(t('copy'),async()=>{
   try{
     await navigator.clipboard.writeText(PostCopy.withTags(item.copy));
     b.innerHTML=icon('ok');b.append(node('span','',t('copied')));
     clearTimeout(b.timer);b.timer=setTimeout(()=>{b.innerHTML=icon('copy');b.append(node('span','',t('copy')))},1700);
   }catch{
     if(!modal.open)details(item);
     const range=document.createRange();range.selectNodeContents(modal.querySelector('.fb-body'));
     const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);notice(t('manual'))
   }
 },'fb-copy','copy');return b
}
function imageLink(file,label,style){
 const link=node('a',style);
 link.href=file.url;
 if(file.mirror)link.dataset.mirror=file.mirror;
 link.download=file.name;
 link.innerHTML=icon('download');
 link.append(node('span','',label));
 return link;
}

// A browser cannot report whether it accepted multiple downloads. Leave
// ordinary same-origin links available for any image the user wants to retry.
let pending;
function saveSet(item){
 if(picker.open)return;
 const heading=node('h2','',item.id+' · '+t('images'));
 heading.id='fbDownloadTitle';
 const top=node('div','fb-top');
 const close=button('',()=>picker.close(),'fb-close','close');
 close.setAttribute('aria-label',ui.t('close'));
 top.append(heading,close);
 const status=node('p','fb-progress');
 status.setAttribute('role','status');
 const grid=node('div','fb-files');
 const links=item.images.map((file,index)=>{
  const link=imageLink(file,'0'+(index+1),'fb-file');
  link.setAttribute('aria-label',t('one')+' 0'+(index+1));
  link.prepend(pic(file));
  grid.append(link);
  return link;
 });
 picker.replaceChildren(top,status,grid,node('p','fb-note',t('manualDownload')));
 picker.showModal();
 window.trackAssetDownload?.("set", links.length);
 const batch=typeof ImageHost!=='undefined'&&links.some(ImageHost.handles)?new AbortController():null;
 picker.onclose=()=>{clearTimeout(pending);batch?.abort()};
 async function next(index){
  if(!picker.open)return;
  status.textContent=t('requesting')+' '+(index+1)+' / '+links.length;
  if(batch&&ImageHost.handles(links[index])){
   try{await ImageHost.saveLink(links[index],batch.signal)}
   catch{status.textContent=t('manualDownload');return}
  }else links[index].click();
  if(index+1<links.length)pending=setTimeout(()=>next(index+1),450);
  else status.textContent=t('sent');
 }
 // Request the first file during the original user gesture.
 next(0);
}
function downloadSetButton(item){
 return button(t('saveSet'),()=>saveSet(item),'primary fb-save-set','download');
}

function postCard(i){
 const card=node('article','fb-card');card.dataset.id=i.id;
 const poster=button('',()=>details(i),'fb-image');
 poster.setAttribute('aria-label',t('see')+' · '+i[ui.lang]);poster.append(pic(i.fixed,i[ui.lang]));
 const zoom=node('span','fb-expand');zoom.innerHTML=icon('expand');poster.append(zoom);
 const meta=node('div','fb-meta');
 meta.append(node('span','fb-code',i.id+' · '+t(i.business)+(i.topic===i.business&&!i.policyTopics?'':' · '+topicLabel(i))),node('span','fb-ratio',layout(i)));
 const h=button(i[ui.lang],()=>details(i),'fb-title');
 const actions=node('div','fb-actions');actions.append(downloadSetButton(i));
 actions.append(copyButton(i));
 card.append(poster,meta,h);if(i.branch)card.append(node('p','fb-branch',i.branch+' · '+i.place));card.append(actions);
 return card;
}
function details(i,selected){
 currentPost=i;mode=selected||'parts';
 const top=node('div','fb-top'),info=node('div','fb-detail-head');
 const heading=node('h2','',i[ui.lang]);heading.id='fb-detail';
 info.append(node('span','fb-code',[i.id,topicLabel(i),i.branch,i.place].filter(Boolean).join(' · ')),heading);
 const close=button('',()=>modal.close(),'fb-close','close');close.setAttribute('aria-label',ui.t('close'));
 top.append(info,close);
 const body=node('div','fb-detail-content');
 const left=node('div','fb-gallery');
 const right=node('div','fb-right');
 const choices=node('div','fb-segment');
 for(const k of ['parts','fixed']){
     const b=button(t(k),()=>details(i,k));b.setAttribute('aria-pressed',String(mode===k));choices.append(b)
   }
 left.append(choices);
 const main=button('',()=>openPhotos(i[ui.lang],files,files.findIndex(f=>f.name===main.dataset.name),mode==='fixed'),'fb-main');
 main.setAttribute('aria-label',t('see'));
 const files=mode==='parts'?i.images:[i.fixed];
 const thumbs=node('div','fb-thumbs');
 const help=node('p','fb-note');
 const single=mode==='parts'?imageLink(files[0],t('one'),'action fb-one'):null;
 const show=n=>{
   const f=files[n];main.replaceChildren(pic(f,i[ui.lang],true));
   main.dataset.name=f.name;
   if(single){single.href=f.url;single.download=f.name;single.dataset.mirror=f.mirror||'';single.querySelector('span').textContent=t('one')+' 0'+(n+1);}
   for(const [k,child] of Array.from(thumbs.children).entries())child.setAttribute('aria-pressed',String(k===n));
   help.textContent=mode==='parts'?('01 → 0'+files.length+'  ·  '+t('order')):(i.dimension||i.fixed.width)+' × '+(i.fixed.height||i.dimension)+'  ·  '+t('fixedHint');
 };
 if(mode==='parts')files.forEach((f,k)=>{
   const b=button('',()=>show(k),'fb-thumb');b.setAttribute('aria-label',t('see')+' 0'+(k+1));b.append(pic(f),node('span','','0'+(k+1)));thumbs.append(b);
 });
 show(0);
 left.append(main,thumbs);
 if(single)left.append(single);
 left.append(help);
 if(i.branch)right.append(node('div','fb-check',t('check')));
 if(i.copy){
   const bar=node('div','fb-caption-head');bar.append(node('strong','',t(i.artworkLang==='zh'?'chineseCopy':'post')),copyButton(i));
   const copy=node('div','fb-body',PostCopy.withTags(i.copy));copy.lang=i.artworkLang;right.append(bar,copy);
 }
 const saveArea=node('div','fb-savearea');
 const fileSize=i.images.reduce((v,f)=>v+f.size,0);
 const get=downloadSetButton(i);get.append(node('small','',' · '+(fileSize/1e6).toFixed(1)+' MB'));
 saveArea.append(get);
 right.append(saveArea);body.append(left,right);
 modal.replaceChildren(top,body);
 if(!modal.open)modal.showModal();
 body.scrollTop=0;
}
modal.onclose=()=>{currentPost=null;mode=null};
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientY>r.bottom||e.clientX>r.right)modal.close()}};
return {saveSet,mount,leave,get active(){return active}};
};
