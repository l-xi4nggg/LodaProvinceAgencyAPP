const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const lib=require('../site/collections.js');
const root=path.join(__dirname,'../site');
const media=vm.runInNewContext(fs.readFileSync(path.join(root,'data.js'),'utf8')+';catalog.media');
const additions=media.filter(x=>x.url.startsWith('media/content/'));
test('all 4222 source codes keep their files and only published items appear in search',()=>{
  assert.equal(additions.length,4222);
  for(const [prefix,count] of [['A',99],['B',99],['C',99],['D',99],['E',99],['F',99],['G',99],['H',99],['I',99],['J',99],['K',99],['L',99],['M',99],['N',99],['O',99],['P',99],['Q',99],['R',99],['S',99],['T',99],['U',99],['V',280],['W',99],['X',99],['Y',99],['Z',99],['AA',99],['AB',99],['AC',99],['AD',99],['AE',99],['AF',99],['AG',99],['AH',99],['AI',99],['AJ',99],['AK',99],['AL',99],['AM',99],['AN',99],['AO',84]]){
    for(let i=1;i<=count;i++){
      const code=prefix+String(i).padStart(2,'0');
      const originals=additions.filter(m=>m.code===code||m.alias===code);
      assert.equal(originals.length,1,code);
      assert.equal(originals[0].video,prefix==='V');
      assert.equal(lib.select(media,'all','all',code).length,originals[0].deleted?0:1,code);
    }
  }
});
test('full poster codes ignore title fragments and retain keyword search',()=>{
  assert.deepEqual(Array.from(lib.select(media,'Content Poster','all','d30'),x=>x.code),['D30']);
  assert.ok(lib.select(media,'Content Poster','all','Send 30').some(x=>x.code==='A99'));
  assert.equal(lib.select(media,'Content Poster','all','B88')[0].thumbnail,'media/content/thumbs/B88.webp');
});
test('localized material titles, files and video covers',()=>{
  for(const item of lib.select(media,'all','all','')){
    assert.match(lib.title(item,'km'),/[\u1780-\u17ff]/);
    assert.doesNotMatch(lib.title(item,'en'),/[\u1780-\u17ff\u4e00-\u9fff]/);
    for(const asset of [item.url,...(item.video?[item.poster]:[]),...(item.thumbnail?[item.thumbnail]:[])]){
      assert.ok(fs.statSync(path.join(root,asset)).size>0,asset);
    }
  }
});
test('Chinese search and titles preserve original codes and aliases',()=>{
  const item=lib.select(media,'Content Poster','L','C55')[0];
  const name=lib.translatedName(item,'zh');
  assert.match(name,/\p{Script=Han}/u);
  assert.equal(lib.title(item,'zh'),'C55 · '+name);
  assert.ok(lib.select(media,'Content Poster','L',name).includes(item));
  assert.match(lib.title(lib.select(media,'all','all','A86')[0],'zh'),/^A40 \/ A86 · /);
  assert.equal(lib.label('S','Video','zh'),'网购');
  assert.equal(lib.label('S','Content Poster','zh'),'网购');
  assert.equal(lib.label('E','Content Poster','zh'),'快递');
  assert.equal(lib.label('zh','Content Poster','zh'),'中文海报');
});
test('every poster appears once in All and only mixed shopping rates appear in two groups',()=>{
  assert.deepEqual(lib.sections('Content Poster'),['L','S','E','commerce','policy','zh','P','all']);
  assert.deepEqual(lib.sections('Video'),['L','S','zh','P','all']);
  assert.deepEqual(lib.sections('all'),['all','L','S','E','commerce','policy','P']);
  for(const category of ['Content Poster','Video','all']){
    const all=lib.select(media,category,'all','');
    const groups=lib.sections(category).filter(g=>g!=='all').map(g=>lib.select(media,category,g,''));
    assert.equal(new Set(all.map(item=>item.url)).size,all.length);
    for(const group of groups)assert.equal(new Set(group).size,group.length);
    assert.deepEqual(new Set(groups.flat()),new Set(all));
    if(category==='Video')assert.equal(groups.flat().length,all.length);
    else{
      const shared=groups[1].filter(item=>groups[2].includes(item));
      assert.equal(groups.flat().length-all.length,shared.length);
      assert.ok(shared.every(item=>!item.video&&lib.posterType(item)==='price'));
      assert.deepEqual(Array.from(shared,x=>x.code).sort(),[
        'B29','D17',...Array.from({length:19},(_,i)=>'D'+(80+i)),
        'E49','E51','E57',...(category==='all'?['G51','G55']:[]),'M22','M23','M24','M25','M26'
      ]);
    }
    if(category!=='all')assert.ok(all.every(x=>x.video===(category==='Video')));
  }
  assert.ok(lib.select(media,'all','D','').every(x=>!x.video));
  assert.equal(lib.select(media,'Content Poster','D','A01').length,0);
  assert.equal(lib.select(media,'Video','P','V07').length,0);
  assert.equal(lib.select(media,'all','all','A86')[0].code,'A40');
});
test('shopping and express separate parcel rates, buying fees and feature posters',()=>{
  const find=(g,code)=>lib.select(media,'Content Poster',g,code);
  for(const [code,group,type] of [['A24','E','price'],['E86','E','price'],['C64','E','air'],
    ['C23','S','price'],['E01','S','highlights'],['B81','S','highlights'],['A86','S','other']]){
    assert.equal(find(group,code).length,1,code);
    assert.equal(lib.posterType(find(group,code)[0]),type,code);
    assert.equal(find(group==='S'?'E':'S',code).length,0,code);
  }
  const campaigns=media.filter(item=>item.group==='D'&&!item.video&&item.artworkLang!=='zh');
  assert.deepEqual(find('S','').filter(item=>lib.posterType(item)==='deals'),campaigns);
  assert.deepEqual(find('D',''),campaigns);
  assert.deepEqual(new Set([...find('S',''),...find('E','')]),
    new Set(media.filter(item=>!item.video&&item.artworkLang!=='zh'&&['S','D','E'].includes(item.group))));
});

test('app shopping examples are highlights and the product tab retains only the 13 sale posters',()=>{
  for(const code of ['C96','C97','C98','C99','D01','D02','D03','D04','D05']){
    const [item]=lib.select(media,'Content Poster','S',code);
    assert.equal(item.code,code);
    assert.equal(lib.posterType(item),'highlights',code);
    assert.equal(lib.select(media,'Content Poster','P',code).length,0,code);
    assert.equal(lib.select(media,'Content Poster','all',code).length,1,code);
  }
  const products=lib.select(media,'Content Poster','P','');
  assert.deepEqual(Array.from(products,x=>x.code).sort(),[
    'B76','B77','B78','B79','B85','B86','B87',...Array.from({length:6},(_,i)=>'Poster '+(19+i))
  ]);
});

test('online purchase offers stay out of Express even with a shipping fee in the fine print',()=>{
  for(const code of ['E92','E93','E94','E95','E96']){
    const found=lib.select(media,'Content Poster','S',code);
    assert.equal(found.length,1,code);
    assert.equal(lib.posterType(found[0]),'price',code);
    assert.equal(lib.select(media,'Content Poster','E',code).length,0,code);
  }
});

test('international freight artwork is searchable in three languages and grouped by its actual content',()=>{
  for(let n=9;n<=92;n++){
    const code='F'+String(n).padStart(2,'0');
    const group=n<=11?'zh':'E';
    const [item]=lib.select(media,'Content Poster',group,code);
    assert.equal(item.code,code);
    assert.equal(lib.select(media,'Content Poster','S',code).length,0);
    assert.equal(lib.posterType(item),n<=11?'zh':'jkv',code);
    if(group==='zh')assert.equal(lib.posterType(item,'zh'),'express',code);
    for(const lang of ['km','en','zh']){
      const title=lib.translatedName(item,lang);
      assert.match(title,lang==='km'?/\p{Script=Khmer}/u:lang==='zh'?/\p{Script=Han}/u:/[A-Za-z]/);
      assert.ok(lib.select(media,'Content Poster',group,title).includes(item),code);
    }
  }
});

test('Chinese artwork follows its service, including the F99 to G01 rollover',()=>{
  for(const code of ['F93','F94','F95','F96','F97','F98','F99',...Array.from({length:45},(_,n)=>'G'+String(n+1).padStart(2,'0'))]){
    const group='zh';
    const [item]=lib.select(media,'Content Poster',group,code);
    assert.equal(item.code,code);
    assert.equal(lib.languageOf(item),'zh');
    assert.ok(['air','express'].includes(lib.posterType(item,'zh')),code);
    for(const lang of ['km','en','zh']){
      const name=lib.translatedName(item,lang);
      assert.match(name,lang==='km'?/\p{Script=Khmer}/u:lang==='zh'?/\p{Script=Han}/u:/[A-Za-z]/);
      assert.ok(lib.select(media,'Content Poster',group,name).includes(item));
    }
  }
  for(const code of ['F95','F96'])assert.match(lib.select(media,'Content Poster','zh',code)[0].zh,/\$0\.14\/件/);
});

test('Chinese branch and domestic rate cards belong to Express Chinese with Cambodian prices intact',()=>{
  for(const code of ['F93','F94']){
    assert.equal(lib.select(media,'Content Poster','L',code).length,0);
    const [row]=lib.select(media,'Content Poster','zh',code);
    assert.equal(lib.posterType(row),'zh');
    assert.equal(lib.posterType(row,'zh'),'express');
    assert.equal(row.url,'media/content/'+code+'.jpg');
    assert.equal(lib.select(media,'Content Poster','all',code).length,1);
    if(code==='F94'){
      assert.match(row.zh,/柬埔寨境内/);
      assert.match(row.en,/Cambodia domestic/);
      assert.match(row.km,/ក្នុងស្រុក/);
      for(const title of [row.km,row.zh,row.en])assert.match(title,/5 .*\$0\.8.*10 .*\$1\.5/);
    }
  }
});
test('Chinese forwarding posters stay in Express even when the purchase was online',()=>{
  for(const code of ['F98','G15','G16','G25','G29','G34','G35']){
    const find=group=>lib.select(media,'Content Poster',group,code);
    assert.equal(find('S').length,0,code);
    assert.equal(find('all').length,1,code);
    const [item]=find('zh');
    assert.equal(lib.posterType(item),'zh');
    assert.equal(lib.posterType(item,'zh'),'express');
    assert.equal(item.url,'media/content/'+code+'.jpg');
  }
});
test('V56 shipping payment guide belongs to App tutorials only',()=>{
  const [guide]=lib.select(media,'Video ការប្រើប្រាស់ APP LODA','all','V56');
  assert.equal(guide.url,'media/content/V56.mp4');
  assert.equal(guide.poster,'media/content/V56.jpg');
  assert.equal(lib.select(media,'Video','all','V56').length,0);
});
test('V77–V84 appear once in App tutorials and stay out of regular videos',()=>{
  for(let n=77;n<=84;n++){
    const code='V'+n;
    const matches=lib.select(media,'Video ការប្រើប្រាស់ APP LODA','all',code);
    assert.equal(matches.length,1,code);
    const [guide]=matches;
    assert.equal(guide.url,'media/content/'+code+'.mp4');
    assert.equal(guide.poster,'media/content/'+code+'.jpg');
    assert.equal(lib.select(media,'Video','all',code).length,0);
    for(const lang of ['km','en','zh'])assert.equal(lib.title(guide,lang),code+' · '+guide[lang]);
  }
});

test('100 new vertical posters follow their service, preserve translated prices and use consecutive codes across G99',()=>{
  const posters=lib.select(media,'Content Poster','all','');
  assert.equal(posters.length,3983);
  assert.equal(posters.filter(m=>m.artworkLang==='zh').length,1300);
  for(let i=0;i<100;i++){
    const code=i<54?'G'+(46+i):'H'+String(i-53).padStart(2,'0');
    const [m]=lib.select(media,'Content Poster','all',code);
    assert.equal(m.code,code);
    assert.equal(m.artworkLang,'zh');
    assert.match(m.file,/_9x16\.jpg$/);
    assert.equal(m.url,'media/content/'+code+'.jpg');
    assert.equal(m.thumbnail,'media/content/thumbs/'+code+'.webp');
    const n=512+i;
    const expected=['G68','G71','H43'].includes(code)?['L','branches']:
      n<=521||n===607?[n===517||n===521?'SE':'S',n===517||n===521?'price':'zh']:
      n<=531?['S','deals']:n>=562&&n<=601?['E','jkv']:['L',n>=542&&n<=551||n===603?'cod':'other'];
    assert.equal(['L','S','E','P'].filter(group=>lib.select([m],'all',group,'').length).join(''),expected[0],code);
    assert.equal(lib.select([m],'Content Poster','zh','').length,1,code);
    const type=expected[1]==='jkv'?'jkv':expected[0]==='L'?'local':'shopping';
    assert.equal(lib.posterType(m,'zh'),type,code);
    assert.equal(lib.posterType(m),expected[1],code);
    if(expected[0]==='SE')assert.match(m.zh,/\$0\.14/);
    for(const lang of ['km','en','zh']){
      const label=lib.translatedName(m,lang);
      assert.match(label,lang==='km'?/\p{Script=Khmer}/u:lang==='zh'?/\p{Script=Han}/u:/[A-Za-z]/);
      assert.ok(lib.select([m],'Content Poster','all',label).includes(m));
      assert.deepEqual(label.match(/\$\d+(?:\.\d+)?/g),m.en.match(/\$\d+(?:\.\d+)?/g));
    }
  }
});

test('Chinese posters have six exclusive subcategories and leave the original language-independent links intact',()=>{
  assert.deepEqual(lib.posterTypes('L'),['packages','rates','cod','branches','other','all']);
  assert.deepEqual(lib.posterTypes('zh'),['express','air','shopping','live','local','jkv','all']);
  assert.deepEqual(lib.posterTypes('S'),['deals','price','highlights','payment','other','all']);
  assert.deepEqual(lib.posterTypes('commerce'),['live','ecommerce','all']);
  assert.deepEqual(lib.posterTypes('E'),['price','air','jkv','other','all']);
  const chinese=lib.select(media,'Content Poster','zh','');
  const counts={local:276,shopping:317,live:15,express:374,air:106,jkv:212};
  const buckets=Object.keys(counts).map(key=>{
    const items=chinese.filter(m=>lib.posterType(m,'zh')===key);
    assert.equal(items.length,counts[key],key);
    return items;
  });
  assert.equal(buckets.flat().length,chinese.length);
  assert.deepEqual(new Set(buckets.flat()),new Set(chinese));
  for(const group of ['L','S','E','commerce','P','D']){
    const items=lib.select(media,'Content Poster',group,'');
    assert.ok(items.every(item=>item.artworkLang!=='zh'),group);
  }
  for(const code of ['G51','G55']){
    const [item]=lib.select(media,'Content Poster','zh',code);
    assert.equal(lib.posterType(item,'zh'),'shopping');
    for(const group of ['S','E'])assert.equal(lib.select(media,'all',group,code)[0],item);
  }
  const regional=lib.select(media,'Content Poster','E','').filter(m=>lib.posterType(m)==='jkv');
  assert.equal(regional.length,228);
  assert.equal(lib.select(media,'all','E','').filter(m=>lib.posterType(m)==='jkv').length,440);
});

test('Chinese posters span every service exactly once and use artwork language, not translated titles',()=>{
 const all=lib.select(media,'Content Poster','all',''),zh=lib.select(media,'Content Poster','zh','');
 assert.deepEqual(zh,all.filter(m=>m.artworkLang==='zh'));
 assert.equal(new Set(zh.map(m=>m.url)).size,1300);
 assert.equal(lib.label('zh','Content Poster','zh'),'中文海报');
 for(const code of ['G40','G46','G51','G55','G66','G76','G96','H01','H46'])assert.ok(zh.some(m=>m.code===code));
 assert.equal(lib.select(media,'Content Poster','zh','D85').length,0);
 assert.equal(lib.select(media,'Content Poster','zh','V85').length,0);
 assert.equal(lib.select([{...zh[0],deleted:true}],'Content Poster','zh','').length,0);
 assert.equal(lib.select([{...zh[0],artworkLang:'km',posterType:'zh'}],'Content Poster','zh','').length,0);
});
test('Chinese small-parcel prices follow the destination in every interface language',()=>{
 const zh=lib.select(media,'Content Poster','zh','');
 for(const item of zh){
  if(/外省/.test(item.zh+' '+(item.copy||''))){
   if(!/金边/.test(item.zh+' '+(item.copy||'')))for(const l of ['km','zh','en'])assert.doesNotMatch(lib.title(item,l),/\$0\.14\b/,item.code);
   continue;
  }
  assert.doesNotMatch(item.file,/0_17/);
  for(const l of ['km','zh','en'])assert.doesNotMatch(lib.title(item,l),/\$0\.17\b/);
 }
 for(const code of ['F10','F95','F96','G40','G51','G55','H94','H95','I88','I89','I90']){
  const m=zh.find(x=>x.code===code);
  for(const l of ['km','zh','en'])assert.match(lib.title(m,l),/\$0\.14\b/,code);
 }
 for(const code of ['D80','D85','B29']){
  const m=lib.select(media,'Content Poster','all',code)[0];
  assert.equal(m.artworkLang,'km');
  assert.match(lib.title(m,'zh'),/\$0\.17\b/);
 }
});

test('Chinese video filter uses clip language, not a translated title, and keeps All last',()=>{
 const clips=['L','S','P'].flatMap((group,i)=>['zh','km','und'].map((artworkLang,j)=>({
  category:'Video',group,artworkLang,video:true,code:'V'+(10+i*3+j),name:'Video',url:group+artworkLang+'.mp4',zh:'中文标题'
 })));
 const others=[{...clips[0],deleted:true,code:'V99'},{...clips[0],category:'Content Poster',video:false,code:'A99'}];
 const find=(group,q='')=>lib.select([...clips,...others],'Video',group,q);
 assert.deepEqual(find('all'),clips);
 assert.deepEqual(find('zh'),clips.filter(m=>m.artworkLang==='zh'));
 for(const group of ['L','S','P']){
  assert.deepEqual(find(group),clips.filter(m=>m.group===group&&m.artworkLang!=='zh'));
 }
 assert.deepEqual(find('zh','V16'),[clips[6]]);
 assert.equal(find('zh','V17').length,0);
 assert.equal(find('P','中文标题').length,2);
 assert.equal(lib.sections('Video').at(-1),'all');
 assert.deepEqual(lib.sections('Video ការប្រើប្រាស់ APP LODA'),[]);
});

test('Published H47 through J52 posters have original artwork language, translated labels and the correct service',()=>{
  const photos=lib.select(media,'Content Poster','all','');
  const added=photos.filter(x=>/^(?:H(?:4[7-9]|[5-9]\d)|I\d{2}|J(?:[0-4]\d|5[0-2]))$/.test(x.code));
  assert.equal(added.length,194);
  const counts={};
  for(const m of added){
    const khmer=/^J/.test(m.code)&&Number(m.code.slice(1))>=29;
    assert.equal(m.artworkLang,khmer?'km':'zh',m.code);
    const group=khmer?'L':'zh';
    assert.equal(lib.select([m],'Content Poster',group,'')[0],m);
    const type=lib.posterType(m,group);
    counts[type]=(counts[type]||0)+1;
    assert.equal(m.url,'media/content/'+m.code+'.jpg');
    assert.equal(m.thumbnail,'media/content/thumbs/'+m.code+'.webp');
    assert.ok(Number.isFinite(Date.parse(m.publishedAt)));
    for(const [lang,re] of [['km',/\p{Script=Khmer}/u],['zh',/\p{Script=Han}/u],['en',/[A-Za-z]/]]){
      assert.match(m[lang],re);
      assert.deepEqual(m[lang].match(/\$\d+(?:\.\d+)?/g),m.en.match(/\$\d+(?:\.\d+)?/g));
      assert.equal(lib.select([m],'Content Poster',group,m[lang])[0],m);
    }
  }
  assert.deepEqual(counts,{local:29,shopping:21,live:10,express:45,air:17,jkv:58,packages:7,cod:2,other:5});
});

test('J53–J83 preserve Chinese express, Khmer rate cards and domestic package plans',()=>{
  const plans=['0.90 2.70','0.80 4.00','0.90 90.00','0.85 255.00','1.00','1.90','2.70','3.40','4.00','10.00','28.50','90.00','255.00','800.00'];
  for(let n=53;n<=83;n++){
    const code='J'+n;
    const group=n<=57?'E':n<=69?'zh':'L';
    const type=n<=57?'price':n<=69?'express':'packages';
    const [m]=lib.select(media,'Content Poster',group,code);
    assert.equal(m.code,code);
    assert.equal(m.artworkLang,group==='zh'?'zh':'km',code);
    assert.equal(lib.posterType(m,group),type,code);
    assert.equal(m.url,'media/content/'+code+'.jpg');
    assert.equal(m.thumbnail,'media/content/thumbs/'+code+'.webp');
    assert.ok(Number.isFinite(Date.parse(m.publishedAt)));
    for(const alt of ['L','S','E','P','zh']){
      assert.equal(lib.select([m],'Content Poster',alt,'').length,Number(group===alt),code);
    }
    const prices=n<=57?'169 145':n<=69?'':plans[n-70];
    for(const [lang,re] of [['km',/\p{Script=Khmer}/u],['zh',/\p{Script=Han}/u],['en',/[A-Za-z]/]]){
      assert.match(m[lang],re);
      assert.equal(lib.select([m],'Content Poster',group,m[lang])[0],m);
      assert.equal(Array.from(m[lang].matchAll(/\$(\d+(?:\.\d+)?)/g),match=>match[1]).join(' '),prices,code);
    }
    if(n>=74){
      const original=media.find(item=>item.code==='J'+(n-33));
      assert.equal(original.deleted,true,original.code);
      assert.equal(original.localType,'packages');
      assert.notEqual(m.url,original.url);
    }
  }
});

test('J84–K29 distinguish branch posters from J95 packing tips, K30 is Vietnam road freight and V86 is a domestic COD video',()=>{
  const added=additions.filter(m=>/^(J(8[4-9]|9\d)|K(?:[0-2]\d|30)|V86)$/.test(m.code));
  assert.equal(added.length,47);
  for(const item of added){
    const {code}=item,video=code==='V86',route=code==='K30';
    const category=video?'Video':'Content Poster',group=route?'E':'L';
    assert.equal(item.artworkLang,'km',code);
    assert.equal(item.category,category,code);
    assert.equal(lib.select(media,category,group,code)[0],item);
    assert.equal(lib.select(media,category,'zh',code).length,0);
    assert.equal(item.url,'media/content/'+code+(video?'.mp4':'.jpg'));
    assert.ok(Number.isFinite(Date.parse(item.publishedAt)));
    if(video)assert.equal(item.poster,'media/content/V86.jpg');
    else{
      assert.equal(lib.posterType(item),route?'jkv':code==='J95'?'other':'branches',code);
      assert.equal(item.thumbnail,'media/content/thumbs/'+code+'.webp');
    }
    for(const [lang,re] of [['km',/\p{Script=Khmer}/u],['zh',/\p{Script=Han}/u],['en',/[A-Za-z]/]]){
      assert.match(item[lang],re);
      assert.ok(lib.select([item],category,group,item[lang]).includes(item),code);
      if(route)assert.match(item[lang],/\$0\.99/);
      if(video)assert.match(item[lang],/COD|货到付款/);
    }
  }
});

test('K31–L12 are individual Khmer posters with full-size downloads and searchable translations',()=>{
  const codes=Array.from({length:81},(_,i)=>i<69?'K'+(31+i):'L'+String(i-68).padStart(2,'0'));
  const groups={
    rates:Array.from({length:41},(_,i)=>'K'+(31+i)),
    packages:['K78','K81','K85','K90','K95','K96','K97','L06','L07'],
    cod:['K72','K77','K80','K87','K91','K92','K93','K94','L04'],
    branches:['K76','K89','L11','L12'],
    live:['K82']
  };
  for(const code of codes){
    const type=Object.keys(groups).find(key=>groups[key].includes(code))||'other';
    const group=type==='live'?'commerce':'L';
    const [item]=lib.select(media,'Content Poster',group,code);
    assert.equal(item.code,code);
    assert.equal(item.artworkLang,'km');
    assert.equal(item.group,group);
    assert.equal(lib.posterType(item,group),type,code);
    assert.equal(item.url,'media/content/'+code+'.jpg');
    assert.equal(item.thumbnail,'media/content/thumbs/'+code+'.webp');
    assert.match(item.file,/_4x5\.jpg$/);
    assert.ok(Number.isFinite(Date.parse(item.publishedAt)));
    for(const lang of ['km','zh','en']){
      assert.ok(item[lang]?.trim(),code);
      assert.equal(lib.select([item],'Content Poster',group,item[lang])[0],item);
    }
  }
});

test('AF36–AF42 sheets and unpriced J41–J50 packages remain in the source only, with J74–J83 still public',()=>{
  const retired=Array.from(media.filter(m=>m.category==='Content Poster'&&m.deleted),m=>m.code).sort();
  const packages=Array.from({length:10},(_,i)=>'J'+(i+41));
  const sheets=Array.from({length:7},(_,i)=>'AF'+(i+36));
  assert.deepEqual(retired,[...sheets,...packages]);
  for(const code of sheets){
    const sheet=media.find(m=>m.code===code);
    assert.ok(fs.existsSync(path.join(root,sheet.url))&&fs.existsSync(path.join(root,sheet.thumbnail)));
    for(const group of ['L','all'])assert.equal(lib.select(media,'Content Poster',group,code).length,0,code);
  }
  for(const code of packages){
    const old=media.find(m=>m.code===code);
    const current='J'+(Number(code.slice(1))+33);
    assert.equal(old.localType,'packages');
    assert.ok(fs.existsSync(path.join(root,old.thumbnail)));
    for(const group of ['L','all']){
      assert.equal(lib.select(media,'Content Poster',group,code).length,0,code);
      const [priced]=lib.select(media,'Content Poster',group,current);
      assert.equal(priced.localType,'packages');
      assert.match(priced.zh,/\$[0-9]/);
    }
  }
});

test('Policy posters are unique, exclusive to Policies and available through both offer filters when applicable',()=>{
  const rows=lib.select(media,'Content Poster','policy','');
  assert.equal(rows.length,335);
  assert.equal(new Set(rows.map(x=>x.url)).size,335);
  const types=lib.posterTypes('policy');
  assert.deepEqual(types,['welcome','referral','fragile','restricted','guide','all']);
  for(const item of rows){
    assert.equal(item.category,'Content Poster');
    assert.ok(lib.itemTypes(item,'policy').every(key=>key!=='all'&&types.includes(key)));
  }
  for(const group of ['L','S','E','commerce','zh','P']){
    assert.ok(!lib.select(media,'Content Poster',group,'').some(x=>rows.includes(x)));
  }
  for(const code of ['L85','P76']){
    const [item]=lib.select(media,'Content Poster','policy',code);
    assert.deepEqual(lib.itemTypes(item,'policy'),['welcome','referral']);
  }
  assert.equal(lib.select(media,'Content Poster','policy','5.50').length,69);
  assert.equal(lib.select(media,'Content Poster','policy','老推新').length,60);
  assert.equal(lib.select(media,'Content Poster','policy','M29').length,0);
  assert.equal(lib.select(media,'Content Poster','policy','C82').length,1);
  assert.equal(lib.select(media,'Video','policy','').length,0);
});

test('December product videos and holiday posters use descriptive downloads and translated titles',()=>{
  const rows=additions.filter(x=>/^V(12[4-9]|13[0-4])$|^S(6[2-9]|7[01])$/.test(x.code));
  assert.equal(rows.length,21);
  for(const item of rows){
    const group=item.video?'P':['S62','S63','S64','S71'].includes(item.code)?'L':'S';
    assert.equal(lib.select(media,item.category,group,item.code)[0],item);
    assert.ok(item.file.startsWith(item.code+'_'));
    assert.doesNotMatch(item.file,/copy_|photo_|video_2026/i);
    for(const language of ['km','zh','en'])assert.ok(item[language].trim());
    if(item.video)assert.equal(lib.select(media,'Video ការប្រើប្រាស់ APP LODA','all',item.code).length,0);
    if(['S69','S70'].includes(item.code))assert.equal(lib.posterType(item,group),'deals');
  }
});
test('Double-letter poster IDs stay distinct from single-letter IDs and paired artwork keeps both ratios',()=>{
  for(const code of ['A01','AA01','AA13','U77','W35']){
    assert.deepEqual(Array.from(lib.select(media,'Content Poster','all',code.toLowerCase()),m=>m.code),[code]);
  }
  for(const [code,ratio] of [['U77','9:16'],['W35','4:5']]){
    const row=lib.select(media,'Content Poster','L',code)[0];
    assert.ok(row.zh.includes(ratio));
  }
  for(const code of ['X95','Y25'])assert.equal(lib.select(media,'Content Poster','zh',code)[0].artworkLang,'zh');
});

test('Chinese small parcel guides quote the destination-specific starting rate',()=>{
 const sets=vm.runInNewContext(fs.readFileSync(path.join(root,'facebook-data.js'),'utf8')+';window.LodaPhotoSets',{window:{}});
 for(const [prefix,start,set,destination,price,wrong] of [['AC',43,'CN-S05','金边','$0.14','$0.17'],['AD',74,'CN-S31','外省','$0.17','$0.14']]){
  const rows=Array.from({length:5},(_,i)=>media.find(m=>m.code===prefix+(start+i)));
  for(const row of [...rows,sets.find(s=>s.id===set)]){
   assert.equal(row.artworkLang,'zh');
   assert.ok(row.copy.includes(destination)&&row.copy.includes(price)&&!row.copy.includes(wrong));
  }
 }
});
