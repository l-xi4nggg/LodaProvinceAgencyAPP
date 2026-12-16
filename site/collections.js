const Collections = (() => {
  const zhTitle=typeof module!=='undefined' ? require('./content-zh.js') : contentTitleZh;
  const labels = {
    all:['ALL','ALL','全部'],
    L:['ក្នុងស្រុក','Local delivery','本土'],
    S:['ទិញអនឡាញ / ដឹកជញ្ជូន','Shopping / Shipping','网购 / 快递'],
    shopping:['ទិញអនឡាញ','Online shopping','网购'],
    D:['ប្រូម៉ូសិន','Shopping deals','活动'],
    P:['ផលិតផល','Products','产品']
  };
  const poster='Content Poster', products='មុខទំនិញដែលអាចផុស';
  function sections(category){
    if(category==='Video')return ['all','L','S','P'];
    if(category===poster||category==='all')return ['all','L','S','D','P'];
    return [];
  }
  function label(key,category,lang){
    return labels[category==='Video'&&key==='S'?'shopping':key][lang==='zh'?2:lang==='en'?1:0];
  }
  function translatedName(item,lang){
    return lang==='zh'?zhTitle(item):lang==='en'?item.en:item.km;
  }
  function title(item,lang){
    if(!item.km||!item.en)return item.name;
    const code=item.alias?item.code+' / '+item.alias:item.code;
    return code+' · '+translatedName(item,lang);
  }
  function select(media,category,group,query){
    const clean=value=>String(value||'').normalize().replace(/[\s\u200b]+/g,'').toLowerCase();
    const q=clean(query);
    const byCode=/^[a-z]\d{2}$/.test(q);
    return media.filter(m=>{
      if(m.deleted)return false;
      const isPoster=m.category===poster||m.category===products;
      if(category==='all'){
        if(!isPoster&&!m.video)return false;
      }else if(category===poster?!isPoster:m.category!==category)return false;
      if(group!=='all'&&group!==(m.group||(m.category===products?'P':'')))return false;
      if(byCode)return clean(m.code)===q||clean(m.alias)===q;
      return !q||[m.code,m.alias,m.name,m.km,m.en,zhTitle(m)].some(s=>clean(s).includes(q));
    });
  }
  return {sections,label,title,translatedName,select};
})();
if(typeof module!=='undefined')module.exports=Collections;
