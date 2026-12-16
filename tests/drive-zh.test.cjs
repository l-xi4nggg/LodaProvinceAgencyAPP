const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const markup=read('drive/Gallery.html');

// Run the actual gallery scripts against local controls, without a Drive session.
function gallery(admin=false){
 const nodes={},listeners={},labels=[];
 class Control{
  constructor(){this.dataset={};this.value='';this.textContent='';}
  addEventListener(){} replaceChildren(){} removeAttribute(){} load(){} reset(){}
  setAttribute(key,value){this[key]=value;}
  showModal(){this.open=true;}
  close(){this.open=false;}
 }
 for(const [tag] of markup.matchAll(/<\w+[^>]*>/g)){
  const id=tag.match(/\bid="([^"]+)"/)?.[1],label=tag.match(/data-i18n-label="([^"]+)"/)?.[1];
  const node=new Control();
  if(id)nodes[id]=node;
  if(label){node.dataset.i18nLabel=label;labels.push(node);}
 }
 nodes.homeLink.href='https://example.org/app/';
 const document={
  body:{dataset:{admin:String(admin),initialLang:'zh'}},documentElement:{dataset:{},style:{}},
  getElementById:id=>nodes[id],querySelectorAll:selector=>selector==='[data-i18n-label]'?labels:[]
 };
 const window={
  addEventListener(type,fn){(listeners[type]??=[]).push(fn);},
  dispatchEvent(event){for(const fn of listeners[event.type]||[])fn(event);}
 };
 const context=vm.createContext({
  document,window,URL,URLSearchParams,location:new URL('https://example.org/app/gallery'),
  CustomEvent:class{constructor(type,init){this.type=type;this.detail=init?.detail;}},
  google:{script:{run:{withSuccessHandler(){return this;},withFailureHandler(){return this;},getPublicConfig(){}}}}
 });
 vm.runInContext(read('site/preferences.js'),context);
 for(const name of ['Client','Management']){
  vm.runInContext(read('drive/'+name+'.html').replace(/^<script>/,'').replace(/<\/script>\s*$/,''),context);
 }
 return {nodes,ui:window.LodaUI,context};
}

test('Drive gallery and admin controls use Chinese and link back with the selected preferences',()=>{
 const {ui,nodes,context}=gallery();
 assert.equal(ui.lang,'zh');
 const keys=[...markup.matchAll(/data-i18n(?:-placeholder|-label)?="([^"]+)"/g)].map(match=>match[1]);
 for(const key of new Set(keys))assert.match(ui.t(key),/\p{Script=Han}/u,key);
 assert.equal(nodes.uploadFab['aria-label'],ui.t('newUpload'));
 assert.equal(context.collectionLabel('other'),ui.t('other'));
 assert.equal(context.collectionLabel('download'),'download');
 assert.equal(new URL(nodes.homeLink.href).searchParams.get('lang'),'zh');
 ui.set({lang:'en',theme:'dark'});
 assert.equal(nodes.closeUpload['aria-label'],'Close');
 assert.equal(new URL(nodes.homeLink.href).searchParams.get('lang'),'en');
 assert.equal(new URL(nodes.homeLink.href).searchParams.get('theme'),'dark');
});

test('Drive language changes preserve upload details and translate session and form feedback',()=>{
 const {ui,nodes,context}=gallery(true);
 assert.equal(nodes.title.textContent,ui.t('adminTitle'));
 context.message('ScriptError: Error: ពាក្យសម្ងាត់មិនត្រឹមត្រូវ',true);
 assert.match(nodes.message.textContent,/密码/);
 assert.match(context.galleryMessage('Invalid map coordinates'),/坐标/);
 assert.equal(context.galleryMessage('Unrecognized error'),'Unrecognized error');
 const name='កញ្ចប់ · 价格';
 context.openUpload('image',{id:'example',name,category:'Agency Profile'});
 context.showProgress('uploading',' 42%');
 ui.set({lang:'en'});
 assert.equal(nodes.message.textContent,'Incorrect password.');
 assert.equal(nodes.progressText.textContent,'Uploading 42%');
 assert.equal(nodes.uploadTitle.textContent,ui.t('replace')+' · '+name);
 ui.set({lang:'km'});
 assert.equal(nodes.message.textContent,'ពាក្យសម្ងាត់មិនត្រឹមត្រូវ');
 assert.equal(nodes.mediaName.value,name);
});
