// One-time import. Run from the project root with a private B2:J sheet export.
// The source directory is read-only. Existing catalog indices are stable admin IDs.
const fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const catalog=vm.runInNewContext(read('site/data.js')+';catalog');
const rows=JSON.parse(read(process.argv[2]||'.local/agency-sheet.json'));
const clean=s=>String(s??'').replace(/[\u200b\ufeff]/g,'').trim();
const norm=s=>clean(s).replace(/\s/g,'').normalize();
const source=JSON.parse(read('../loda-branch-map/data/branches.json'));
const agents=catalog.branches;
const mapCodes=source.filter(x=>x.region_type==='prov').map(x=>x.code);
const appCodes=agents.map(x=>x.code).filter(Boolean), sheetCodes=rows.map(x=>x[4]).filter(Boolean);
const diff=(a,b)=>a.filter(c=>!b.includes(c));
const report={heldFromFinder:['125','272','318','474','496','616','652','749'],before:{sheet:rows.length,app:agents.length,map:source.length,
 sheetOnlyVsApp:diff(sheetCodes,appCodes),appOnlyVsSheet:diff(appCodes,sheetCodes),
 sheetOnlyVsMap:diff(sheetCodes,mapCodes),mapOnlyVsSheet:diff(mapCodes,sheetCodes),
 duplicates:appCodes.filter((c,i)=>appCodes.indexOf(c)!==i)},changes:[],mapDifferences:[],review:[]};
const translation=new Map();
for(const row of rows){
 let [zh,province,cn,name,code,a,b,c,sale]=row.map(clean);
 if(!name||!sale)throw Error('Incomplete row '+code);
 if(code==='612')province='ខេត្តកំពង់ធំ';
 const phone=[a,b,c].filter(Boolean).join(' / ');
 const bySale=agents.find(x=>norm(x.sale)===norm(sale));
 let item=bySale?.code===code||(!code&&bySale)|| (code==='749'&&bySale?.code==='479') ? bySale : agents.find(x=>code&&x.code===code);
 if(item&&norm(item.sale)!==norm(sale)&&code!=='222')throw Error('Check sale '+code);
 if(!item){
   item={map:'',district:'',profile:''};
   agents.push(item);
 }
 const values={name,code,phone,sale,province};
 const changes=Object.keys(values).filter(k=>norm(item[k])!==norm(values[k]));
 if(!item.profile){
   const media=catalog.media.filter(m=>m.category==='Agency Profile'&&norm(m.name)===norm(sale));
   if(media.length===1)item.profile=media[0].url;
   else report.review.push({code,reason:'profile'});
 }
 if(changes.length)report.changes.push({code,changes});
 Object.assign(item,values);
 translation.set(item,{name_zh:cn,province_zh:zh});
}
const fields='id code region_type province_zh province_km province_en name_zh name_km phone salesman postal_code maps_url lat lon image photo_status avatar'.split(' ');
const data=source.map(raw=>{
 const r=Object.fromEntries(fields.map(k=>[k,raw[k]]));
 if(r.region_type==='pp')return r;
 const item=agents.find(x=>x.code===r.code);
 if(!item)return r;
 const mismatches=Object.entries({name_km:'name',phone:'phone',salesman:'sale',province_km:'province'}).filter(([k,v])=>norm(r[k])!==norm(item[v])).map(([k])=>k);
 if(mismatches.length)report.mapDifferences.push({code:r.code,mismatches});
 if(r.code==='612'){
   report.review.push({code:r.code,reason:'Relocated. Historical coordinates and storefront retained only in source.'});
   return {id:r.id,region_type:'prov',code:r.code};
 }
 // Keep only geographic fields and unmatched data. The catalog owns contact information.
 for(const key of ['name_km','phone','salesman','avatar'])delete r[key];
 return r;
});
for(const [item,labels] of translation)Object.assign(item,labels);
report.noMapRecord=agents.filter(a=>!mapCodes.includes(a.code)).map(a=>a.code||a.sale);
report.missingPhotos=source.filter(r=>!r.image||r.photo_status!=='ok').map(r=>r.code);
if(new Set(agents.map(x=>x.code).filter(Boolean)).size!==agents.filter(a=>a.code).length)throw Error('Duplicate code');
fs.writeFileSync('site/data.js','const catalog='+JSON.stringify(catalog)+';\n');
write('site/map/data/branches.json',data);
write('reports/branch-map-comparison.json',report);
console.log('Directory',agents.length,'map',data.length,'review',report.review);
