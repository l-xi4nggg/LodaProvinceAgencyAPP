// Join locations by original warehouse code before applying stable admin overrides.
const BranchData = (() => {
  const clean = s => String(s || '').normalize().replace(/[\s\u200b-\u200d\ufeff]/g,'').toLowerCase();
  function directory(rows, changes={}) {
    const list = rows.map((row,i) => {
      const id='branch:'+i;
      return {...row,...changes[id],id};
    });
    for(const [id,row] of Object.entries(changes))
      if(id.startsWith('new:') && row.name) list.push({...row,id});
    return list;
  }
  function join(geo,rows,snapshot={}) {
    const changes=snapshot.branchOverrides||{};
    const live=directory(rows,changes);
    const indexes=new Map(rows.map((a,i)=>[a.code,i]).filter(([code])=>code));
    const seen=new Set();
    const provinces=new Map(geo.filter(g=>g.province_km).map(g=>[clean(g.province_km),g]));
    function merge(g,a){
      seen.add(a.id);
      if(a.deleted)return null;
      const change=changes[a.id]||{};
      const province=provinces.get(clean(a.province).replace('កណ្តាល','កណ្ដាល'));
      const media=snapshot.overrides?.['static:'+a.profile];
      const src=media?.deleted?'':media?.thumbnail||media?.url||a.profile||'';
      const avatar=src.startsWith('media/')?'../'+src:/^https:\/\//i.test(src)?src:'';
      const moved=change.province && clean(change.province)!==clean(g.province_km);
      const hasPoint=[a.lat,a.lng].every(v=>v!=null&&v!==''&&Number.isFinite(+v));
      const changedMap=Object.hasOwn(change,'map') && change.map!==g.maps_url;
      return {...g,id:g.id||a.id,code:a.code,name_km:a.name,
        name_zh:change.name?change.name:a.name_zh||g.name_zh,
        province_km:province?.province_km||a.province,province_zh:province?.province_zh||(moved?undefined:a.province_zh||g.province_zh),
        province_en:province?.province_en||(!moved?g.province_en:''),
        phone:a.phone,salesman:a.sale,avatar,
        image:moved?'':g.image,postal_code:moved?'':g.postal_code,
        lat:hasPoint?a.lat:moved||changedMap?null:g.lat,
        lon:hasPoint?a.lng:moved||changedMap?null:g.lon,
        maps_url:hasPoint?'':changedMap?change.map:moved?'':g.maps_url||a.map};
    }
    const locations=geo.map(g=>g.region_type==='prov'&&indexes.has(g.code)
      ?merge(g,live[indexes.get(g.code)]):g);
    // Keep previously retired or hidden codes out of the new finder until reviewed.
    const held=new Set(['125','272','318','411','450','453','474','483','496','616','652','749']);
    for(const a of live)if(!seen.has(a.id)&&!held.has(a.code))locations.push(merge({region_type:'prov'},a));
    return locations.filter(Boolean);
  }
  function matches(b,query){
    const q=clean(query);
    if(!q)return true;
    if(/^\d+$/.test(q)){
      if(q.length>=6)return clean(b.phone).includes(q);
      return !!b.code && clean(b.code).replace(/^0+/,'')===q.replace(/^0+/,'');
    }
    return [b.name_zh,b.name_km,b.salesman,b.phone].some(v=>clean(v).includes(q));
  }
  function profileIndex(rows,changes){
    const index=new Map();
    for(const b of directory(rows,changes)){
      if(b.deleted||!b.profile)continue;
      if(!index.has(b.profile))index.set(b.profile,[]);
      index.get(b.profile).push(b);
    }
    return index;
  }
  function warehouses(index,item){
    const key=item.id?.startsWith('static:')?item.id.slice(7):item.url;
    return index.get(key)||index.get(item.url)||index.get(item.thumbnail)||[];
  }
  function profileResults(items,index,query){
    const q=clean(query).replace(/[០-៩]/g,d=>String(d.charCodeAt(0)-0x17e0));
    if(!q)return items;
    if(/^\d+$/.test(q))return items.filter(item=>warehouses(index,item).some(b=>clean(b.code)===q));
    const exact=[],others=[];
    for(const item of items){
      const branches=warehouses(index,item);
      if(branches.some(b=>clean(b.code)===q))exact.push(item);
      else if(clean(item.name).includes(q)||branches.some(b=>[b.name,b.name_zh,b.sale].some(v=>clean(v).includes(q))))others.push(item);
    }
    return exact.concat(others);
  }
  function sortProfiles(items,index,order){
    if(order!=='asc'&&order!=='desc')return items;
    const direction=order==='asc'?1:-1;
    return items.map(item=>{
      const code=clean(warehouses(index,item)[0]?.code);
      return {item,number:code && Number.isFinite(+code)?+code:null};
    }).sort((a,b)=>{
      if(a.number===null||b.number===null)return (a.number===null)-(b.number===null);
      return direction*(a.number-b.number);
    }).map(entry=>entry.item);
  }
  return {directory,join,matches,profileIndex,warehouses,profileResults,sortProfiles};
})();
if(typeof module!=='undefined')module.exports=BranchData;
