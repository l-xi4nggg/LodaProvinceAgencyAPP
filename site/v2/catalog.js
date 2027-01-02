'use strict';
// Keep classification and aliases in the shared catalog. A single ID can
// match more than one price or policy filter without duplicating a card.
const LibraryCatalog=(()=>{
  // Keep withdrawn files and IDs in the source archive, outside every public index.
  const isPublished=item=>!item.deleted&&!item.suspended&&item.images?.length!==5;
  const services={L:'本土',S:'网购','loda-family':'卡通视频',E:'快递',P:'产品',policy:'政策',branches:'网点海报',commerce:'直播与电商',
    local:'本土',shopping:'网购',express:'快递',live:'直播',ecommerce:'电商'};
  const branchTopics={network:'网点介绍',contacts:'门店联系方式',visit:'门店指引',counter:'柜台沟通'};
  const topics={packages:'套餐',rates:'常规报价',cod:'COD',other:'其它',...branchTopics,deals:'包邮',
    price:'价格',highlights:'关键词',payment:'支付',air:'空运',jkv:'韩越海报',welcome:'新客优惠',
    referral:'老推新',fragile:'易碎品',restricted:'特殊货',guide:'寄件规范',live:'直播',ecommerce:'电商',
    shops:'商家',plans:'套餐',people:'人物',life:'日常',tips:'技巧'};
  const seasons={season1:'网购第一季',season2:'网购第二季',domestic:'本土'};
  // Only add pairs after both originals (and, for videos, timelines) are verified.
  const families=[];
  const normalize=v=>String(v||'').normalize('NFKC').replace(/[\s\u200b-\u200d\ufeff]/g,'').toLowerCase()
    .replace(/[០-៩]/g,d=>String(d.charCodeAt(0)-0x17e0));
  function ratio(w,h){
    if(!w||!h)return '';
    for(const [a,b] of [[1,1],[4,5],[9,16],[16,9],[3,4],[4,3],[2,1],[2,3],[3,2],[5,4]])
      if(Math.abs(w/h-a/b)<0.012)return a+':'+b;
    return w<h?'竖版':'横版';
  }
  function build(catalog,sets,captions,meta,C,B,zh,overrides={}){
    const branchIndex=B.profileIndex(catalog.branches,overrides.branchOverrides);
    function file(f,key){
      const info=meta[f.url];
      if(!info)throw Error('File index needs a refresh: '+f.url);
      const name=f.file||f.name;
      return {...info,key:f.fileId||key,name,src:f.hosted||f.url+'?v='+info.hash,mirror:f.mirror,videoRevision:f.videoRevision,ratio:ratio(info.w,info.h),
        ext:f.url.split('.').pop().toUpperCase().replace('JPEG','JPG')};
    }
    const rows=[];
    for(const raw of catalog.media){
      const x={...raw,...overrides.overrides?.['static:'+raw.url]};
      if(!isPublished(raw)||!isPublished(x))continue;
      const branch=x.category==='Agency Profile',type=branch?'branch':x.video?(x.category==='Video'?'video':'guide'):'poster';
      const lang=branch?'km':C.languageOf(x);
      const stations=branch?B.warehouses(branchIndex,{url:raw.url}):[];
      // Published profile keys are kept across contact changes. Historical paths
      // are the fallback for profiles with no code, including shared profiles.
      const id=x.libraryId||x.code||'BR-'+raw.url.split('/').pop().split('.')[0];
      let groups=[],subs=[];
      if(type==='poster'){
        if(x.group==='L'&&x.localType==='branches'){
          groups=[services.branches];
          subs=[branchTopics[x.branchTopic||'network']];
          if(!subs[0])throw Error('Unknown branch poster topic: '+id);
        }else if(lang==='zh'&&x.group==='policy'){
          groups=[services.policy];
          subs=C.itemTypes(x,'policy').map(k=>topics[k]).filter(Boolean);
        }else if(lang==='zh'){
          const key=C.posterType(x,'zh');
          groups=[key==='local'?'本土':key==='shopping'?'网购':key==='live'?'直播与电商':'快递'];
          subs=[key==='express'?'一般快递':topics[key]||topics[x.posterType]||topics[x.localType]].filter(Boolean);
        }else{
          const keys=C.sections('Content Poster').filter(k=>!['zh','all'].includes(k)&&C.select([x],'Content Poster',k,'').length);
          groups=keys.map(k=>services[k]);
          subs=[...new Set(keys.flatMap(k=>C.itemTypes(x,k)).map(k=>topics[k]).filter(Boolean))];
        }
      }else if(type==='video'&&x.videoSeries==='loda-family'){
        groups=[services[x.videoSeries]];
        const section=x.group==='L'?seasons.domestic:seasons['season'+x.videoSeason];
        if(!section)throw Error('Unknown LODA Family section: '+id);
        subs=[section];
      }else{
        groups=[branch?'网点':services[x.group]||'其它'];
      }
      const f=file(raw,'main');
      if(branch)f.ext='PNG';
      const station=stations.map(s=>s.code).join(' / ');
      const title=branch?x.name:zh(x);
      rows.push({id,code:x.code,alias:x.alias,lang,type,groups,subs,station,stations,title,km:x.km||x.name,en:x.en||x.name,
        facebookCover:type==='poster'&&x.facebookCover===true,newYear:type==='poster'&&x.newYear===true,copy:x.copy,
        cartoon:type==='video'&&x.videoSeries==='loda-family',
        postTopic:x.localType||x.posterType||(x.group==='D'?'deals':''),
        thumb:x.thumbnail||x.poster?(x.thumbnail||x.poster)+'?v='+f.hash:f.src,files:[f],publishedAt:x.publishedAt,duration:f.seconds,
        pinned:x.pinnedTutorial,search:[station,...stations.flatMap(s=>[s.name,s.name_zh,s.sale,s.province,s.province_zh])]});
    }
    for(const s of sets){
      if(!isPublished(s))continue;
      const files=s.images.map(f=>file(f,f.id||f.url.split('/').pop().replace(/\.[^.]+$/,'')));
      if(new Set(files.map(f=>f.key)).size!==files.length)throw Error('Duplicate file ID: '+s.id);
      const sub=s.policyTopics||[s.topic];
      rows.push({id:s.id,alias:s.alias,type:'set',lang:s.artworkLang,groups:[services[s.business]],
        subs:sub.map(k=>topics[k]).filter(Boolean),publishedAt:s.publishedAt,files,km:s.km,en:s.en,title:s.zh,copy:s.copy,
        thumb:s.fixed.thumbnail||s.fixed.hosted||s.fixed.url,search:[s.branch,s.branchName,s.place]});
    }
    for(const c of captions){
      if(!isPublished(c))continue;
      rows.push({id:c.code,type:'copy',lang:c.artworkLang||'km',groups:['文案'],subs:[],copy:c.text,title:zh(c),
        en:c.en,km:c.km,publishedAt:c.publishedAt,files:[{key:'copy',...meta[c.code],text:c.text,name:c.code+'.txt',ext:'TXT'}]});
    }
    const byId=new Map();
    for(const a of rows){
      if(byId.has(a.id)||!a.id||!a.groups[0]||!Number.isFinite(Date.parse(a.publishedAt)))throw Error('Invalid asset: '+a.id);
      byId.set(a.id,a);
      a.search??=[];
      a.group=a.groups[0];a.sub=a.subs[0];a.time=Date.parse(a.publishedAt);
      a.ratio=a.duration?a.files[0].w<a.files[0].h?'竖版':'横版':a.files[0].ratio;
      a.version=a.files.map(f=>f.hash).sort().join('.');
    }
    linkEditions(byId,families);
    return rows;
  }
  function linkEditions(byId,verified){
    for(const [km,cn,sameTimeline] of verified){
      const a=byId.get(km),b=byId.get(cn);
      if(!a||!b||a.type!==b.type||a.lang!=='km'||b.lang!=='zh')continue;
      if(a.family||b.family)throw Error('Duplicate edition mapping: '+km);
      a.family=b.family=km;
      if(sameTimeline===true&&a.type==='video'&&a.duration===b.duration)a.timeline=b.timeline=km;
    }
  }
  return {build,isPublished,services,topics,seasons,normalize,ratio,linkEditions};
})();
if(typeof module!=='undefined')module.exports=LibraryCatalog;
