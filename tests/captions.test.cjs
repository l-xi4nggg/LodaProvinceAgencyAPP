const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const site=file=>fs.readFileSync(path.join(__dirname,'../site',file),'utf8');

// Exercise the public library, independently of the Apps Script gallery.
function library(view='captions',media=[],IntersectionObserver){
 const nodes={},clipboard=[];
 function element(tag){
  return {tag,value:'',children:[],dataset:{},classList:{toggle(){},add(){}},isConnected:true,
   setAttribute(){},focus(){},showModal(){this.open=true;},close(){this.open=false;},
   append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;}};
 }
 for(const [,tag,id] of site('index.html').matchAll(/<(\w+)\b[^>]*\bid="([^"]+)"/g))nodes[id]=element(tag);
 nodes.profileSort.options=[{},{},{}];
 const window={IntersectionObserver,LodaUI:{lang:'en',t:key=>key},addEventListener(){},
  getSelection:()=>({selectAllChildren:node=>{window.selected=node.textContent;}})};
 const context=vm.createContext({window,URL,URLSearchParams,location:new URL('https://example.org/?view='+view),
  history:{replaceState(){}},document:{createElement:element,getElementById:id=>nodes[id]},
  catalog:{media,branches:[]},sharedGalleryURL:'',BranchData:require('../site/branch-data.js'),
  Collections:require('../site/collections.js'),setTimeout(){},clearTimeout(){},
  navigator:{clipboard:{writeText:async text=>clipboard.push(text)}}});
 const items=vm.runInContext(site('captions.js')+';captionLibrary',context);
 vm.runInContext(site('app.js'),context);
 return {nodes,context,items,clipboard,buttons:i=>nodes.results.children[i].children.at(-1).children};
}
test('scrolling near the end appends one batch without replacing players and stops at the last item',()=>{
 const media=Array.from({length:53},(_,i)=>({name:'Video '+i,category:'Video',video:true,url:i+'.mp4'}));
 let observer;
 class Observer{
  constructor(notify){this.notify=notify;observer=this;}
  observe(target){this.target=target;}
  disconnect(){this.target=null;}
 }
 const {nodes}=library('videos',media,Observer);
 const {results,more}=nodes,player=results.children[0].children[0];
 assert.equal(observer.target,more);
 observer.notify([{isIntersecting:false}]);
 assert.equal(results.children.length,24);
 observer.notify([{isIntersecting:true}]);
 assert.equal(results.children.length,48);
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
 const {nodes,context}=library('',media,Observer);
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
 const {nodes}=library('posters',media);
 nodes.more.onclick();
 assert.equal(nodes.results.children.length,48);
 nodes.topics.children[1].onclick();
 assert.equal(nodes.results.children.length,24);
 nodes.more.onclick();
 assert.equal(nodes.results.children.length,30);
 assert.equal(nodes.more.hidden,true);
});
test('unrelated sync preserves video and tutorial players while moderation still applies',()=>{
 for(const [view,category] of [['videos','Video'],['tutorials','Video ការប្រើប្រាស់ APP LODA']]){
  const item={name:'Example',video:true,category,url:'media/test.mp4',file:'test.mp4'};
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
 assert.equal(nodes.filters.children.at(-1).textContent,'Caption');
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
