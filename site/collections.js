const Collections = (() => {
  const zhTitle=typeof module!=='undefined' ? require('./content-zh.js') : contentTitleZh;
  const labels = {
    all:['ALL','ALL','全部'],
    L:['ក្នុងស្រុក','Local delivery','本土'],
    S:['ទិញអនឡាញ','Online shopping','网购'],
    E:['បញ្ញើរហ័ស','Express','快递'],
    policy:['គោលការណ៍','Policies','政策'],
    commerce:['ផ្សាយផ្ទាល់ / ពាណិជ្ជកម្មអេឡិចត្រូនិក','Live / E-commerce','直播 / 电商'],
    D:['ប្រូម៉ូសិន','Shopping deals','活动'],
    P:['ផលិតផល','Products','产品'],
    zh:['ផ្ទាំងផ្សាយភាសាចិន','Chinese posters','中文海报'],
    zhVideos:['វីដេអូភាសាចិន','Chinese videos','中文视频']
  };
  const poster='Content Poster', products='មុខទំនិញដែលអាចផុស';
  function sections(category){
    if(category==='Video')return ['L','S','zh','P','all'];
    if(category===poster)return ['L','S','E','commerce','policy','zh','P','all'];
    if(category==='all')return ['all','L','S','E','commerce','policy','P'];
    return [];
  }
  function label(key,category,lang){
    const id=key==='zh'&&category==='Video'?'zhVideos':key;
    return labels[id][lang==='zh'?2:lang==='en'?1:0];
  }
  // The first entry is the default on both group clicks and direct links.
  function posterTypes(group){
    if(group==='L')return ['packages','rates','cod','branches','other','all'];
    if(group==='S')return ['deals','price','highlights','payment','other','all'];
    if(group==='commerce')return ['live','ecommerce','all'];
    if(group==='E')return ['price','air','jkv','other','all'];
    if(group==='policy')return ['welcome','referral','fragile','restricted','guide','all'];
    if(group==='zh')return ['express','air','shopping','live','local','jkv','all'];
    return [];
  }
  // The old S collection mixed two services. Classify the artwork by stable code,
  // independently of translated titles, aliases and the order of catalog updates.
  const sharedRates=new Set([
    'B29','D17','D80','D81','D82','D83','D84','D85','D86','D87','D88','D89',
    'D90','D91','D92','D93','D94','D95','D96','D97','D98',
    'E49','E51','E57'
  ]);
  // On E92–E96 the shipping fee is secondary to the online purchase offer.
  const shoppingRates=new Set(['C08','C23','C24','C25','C26','E92','E93','E94','E95','E96']);
  const expressRates=new Set([
    'A24','A25','A26','A27','A29','A35','A36','A37','A38','A39','A69','A70',
    'B03','B23','E86','Poster 72','Poster 74'
  ]);
  const expressOther=new Set([
    'A30','A41','A43','A44','A45','A46','A47','A48','A67',
    'B67','B68','B69','B71','B92','B98','B99',
    'C01','C29','C34','C67','C68','C69','C70','C71','C72','C73','C74',
    'C76','C77','C78','C79','C80','C81','C82','C83','C84','C85','C86','C87',
    'D10','D11','E76','E80','Poster 71'
  ]);
  const highlights=new Set([
    'A85','A96','A97','A98','B06','B19','B20','B21','B22','B30','B31','B56','B81','B82','B89','B91','B95','B97',
    'Poster 34','Poster 36','Poster 37','Poster 38','Poster 39','Poster 40','Poster 68','Poster 70',
    'C09','C19','C20','C21','C22','C27',
    'D14','D15','D18','D19','D21','D22','D23','D24','D25','D26','D27','D28','D29',
    'D30','D31','D32','D33','D34','D35','D36','D37','D38','D39','D40','D41','D42','D43','D44',
    'D45','D46','D47','D48','D49','D50','D51','D52','D53','D54','D55','D56','D57','D58','D59','D60','D99',
    'E01','E02','E03','E04','E05','E06','E07','E08','E09','E10','E11','E12','E13','E14','E15',
    'E16','E17','E18','E19','E20','E21','E22','E23','E24','E25','E26','E27','E28','E29','E30',
    'E31','E32','E33','E34','E35','E36','E39','E46','E47','E48','E52','E53','E55','E56','E58','E59'
  ]);
  // New records can set group S/E, posterType and sharedPrice directly.
  function sharedPrice(item){
    return item.sharedPrice===true || (item.group==='S'&&sharedRates.has(item.code));
  }
  function isExpress(item){
    return item.group==='E'||expressRates.has(item.code)||expressOther.has(item.code);
  }
  function posterType(item,group){
    // Chinese posters use one primary service even when a price is shared.
    if(group==='zh'){
      if(['air','live','jkv'].includes(item.posterType))return item.posterType;
      if(item.group==='L')return 'local';
      if(isExpress(item))return 'express';
      return 'shopping';
    }
    if(item.group==='commerce')return item.posterType==='live'?'live':'ecommerce';
    if(item.group==='L')return item.localType||'other';
    if(item.group==='D')return 'deals';
    if(sharedPrice(item))return 'price';
    if(item.posterType)return item.posterType;
    if(item.group==='S'){
      if(expressRates.has(item.code)||shoppingRates.has(item.code))return 'price';
      if(highlights.has(item.code))return 'highlights';
    }
    return 'other';
  }
  // A combined offer belongs to both filters but remains one download in All.
  function itemTypes(item,group){
    const primary=posterType(item,group);
    if(group==='policy'&&item.secondaryType&&item.secondaryType!==primary)return [primary,item.secondaryType];
    return [primary];
  }
  function matchesGroup(item,group,isPoster){
    if(group==='all')return true;
    if(group==='zh')return (isPoster||item.video)&&languageOf(item)==='zh';
    if(!isPoster)return item.group===group;
    if(item.group==='D')return group==='S'||group==='D';
    if(item.group==='S'||item.group==='E'){
      if(sharedPrice(item))return group==='S'||group==='E';
      return group===(isExpress(item)?'E':'S');
    }
    return group===(item.group||(item.category===products?'P':''));
  }
  function translatedName(item,lang){
    return lang==='zh'?zhTitle(item):lang==='en'?item.en:item.km;
  }
  function title(item,lang){
    if(!item.km||!item.en)return item.name;
    const code=item.alias?item.code+' / '+item.alias:item.code;
    return code+' · '+translatedName(item,lang);
  }
  const policyTerms={
    welcome:'新客 新注册 新人 运费券 $5.50 new customer coupon អ្នកថ្មី',
    referral:'老推新 邀请好友 推荐好友 推荐奖励 refer a friend ណែនាំមិត្តភក្តិ',
    fragile:'易碎品 fragile ទំនិញងាយបែក',
    restricted:'敏感货 特殊品 特殊货 禁运品 restricted goods ទំនិញហាមឃាត់',
    guide:'寄件规范 寄件须知 packaging rules ការវេចខ្ចប់'
  };
  function select(media,category,group,query){
    const clean=value=>String(value||'').normalize().replace(/[\s\u200b]+/g,'').toLowerCase();
    const q=clean(query);
    const byCode=/^[a-z]{1,2}\d{2,}$/.test(q);
    return media.filter(m=>{
      if(m.deleted)return false;
      const isPoster=m.category===poster||m.category===products;
      if(category==='all'){
        if(!isPoster&&!m.video)return false;
      }else if(category==='Facebook Cover'){
        if(!isPoster||!m.facebookCover)return false;
      }else if(category===poster?!isPoster:m.category!==category)return false;
      // Poster and video tabs reserve Chinese content for their own filter and All.
      if((category===poster||category==='Video')&&group!=='all'&&group!=='zh'&&languageOf(m)==='zh')return false;
      if(!matchesGroup(m,group,isPoster))return false;
      if(byCode)return clean(m.code)===q||clean(m.alias)===q;
      if(!q||[m.code,m.alias,m.name,m.km,m.en,zhTitle(m)].some(s=>clean(s).includes(q)))return true;
      return m.group==='policy'&&itemTypes(m,'policy').some(k=>clean(policyTerms[k]).includes(q));
    });
  }
  const codes=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
  function languageOf(item){
    if(item.category==='Agency Profile'){
      if(/\p{Script=Han}/u.test(item.name))return 'zh';
      return /\p{Script=Khmer}/u.test(item.name)?'km':'und';
    }
    if(item.artworkLang)return item.artworkLang;
    if(item.posterType==='zh')return 'zh';
    return item.category===poster?'km':'und';
  }
  function sortMedia(items,order,lang){
    if(order==='default'||order==='asc'||order==='desc')return items;
    const rows=items.slice();
    const byCode=(a,b)=>codes.compare(a.code||a.name||a.id,b.code||b.name||b.id);
    if(order==='az')return rows.sort(byCode);
    if(order==='za')return rows.sort((a,b)=>byCode(b,a));
    if(order==='title'||order==='name'){
      const collator=new Intl.Collator(lang,{numeric:true,sensitivity:'base'});
      const text=item=>order==='name'?item.name:translatedName(item,lang);
      return rows.sort((a,b)=>collator.compare(text(a),text(b))||byCode(a,b));
    }
    if(order==='newest'||order==='oldest'){
      const direction=order==='newest'?-1:1;
      return rows.sort((a,b)=>{
        const x=Date.parse(a.publishedAt),y=Date.parse(b.publishedAt);
        if(!Number.isFinite(x)||!Number.isFinite(y))return Number.isFinite(y)-Number.isFinite(x);
        // Keep the curated sequence within a batch of Facebook sets.
        if(a.images&&b.images)return (x-y)*direction;
        // Captions uploaded in a single batch share a timestamp.
        return (x-y)*direction||byCode(a,b)*(a.text&&b.text?direction:1);
      });
    }
    // Keep the original order within each group, independent of the UI language.
    return rows.sort((a,b)=>Number(languageOf(b)===order)-Number(languageOf(a)===order));
  }
  return {sections,label,title,translatedName,select,posterTypes,posterType,itemTypes,sortMedia,languageOf};
})();
if(typeof module!=='undefined')module.exports=Collections;
