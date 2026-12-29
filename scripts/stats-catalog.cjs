'use strict';
// Only already-public, published artwork. Never include branch contacts, user records or counts.
const fs=require('node:fs'),path=require('node:path');
const title=require('../site/content-zh.js');
const {isPublished}=require('../site/v2/catalog.js');
function publicItems(site,catalog){
  const rows=Object.create(null);
  function add(type,id,name,thumb){
    if(!/^[A-Za-z0-9][A-Za-z0-9 _-]{0,47}$/.test(id||''))return;
    if(!/^media\/[a-zA-Z0-9_\-/ .]+\.(webp|png|jpe?g)$/i.test(thumb)||thumb.includes('..'))thumb='';
    const key=type+':'+id;
    if(rows[key])throw Error('Duplicate material code: '+key);
    rows[key]={type,id,title:name||id,thumb};
  }
  for(const x of catalog.media){
    if(!isPublished(x)||x.category==='Agency Profile')continue;
    add(x.video?(x.category==='Video'?'video':'guide'):'poster',x.libraryId||x.code,title(x),x.thumbnail||x.poster||(!x.video&&x.url));
  }
  const sets=JSON.parse(fs.readFileSync(path.join(site,'facebook-data.js'),'utf8').trim().split(/=\s*(?=\[)/,2)[1].slice(0,-1));
  for(const s of sets.filter(isPublished))add('set',s.id,s.zh,s.fixed.thumbnail||s.fixed.url);
  return rows;
}
module.exports=publicItems;
