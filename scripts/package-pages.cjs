'use strict';
// Keep source files and their codes for import deduplication. The website gets
// only published media and previews, including on direct requests for old URLs.
const fs=require('node:fs');
const path=require('node:path');

// Calculate sizes in the serving/packaging step, not in the source catalog.
function sizedCatalog(site,catalog){
  for(const item of catalog.media){
    if(!item.deleted&&item.url.startsWith('media/'))item.bytes=fs.statSync(path.join(site,item.url)).size;
  }
  return 'const catalog='+JSON.stringify(catalog)+';\n';
}

function packagePages(site,output){
  const data=fs.readFileSync(path.join(site,'data.js'),'utf8').trim();
  const catalog=JSON.parse(data.slice('const catalog='.length,-1));
  const removed=new Set();
  catalog.media=catalog.media.filter(item=>{
    if(!item.deleted)return true;
    for(const file of [item.url,item.poster,item.thumbnail])if(file)removed.add(file);
    return false;
  });
  for(const item of catalog.media){
    for(const file of [item.url,item.poster,item.thumbnail])removed.delete(file);
  }
  if(fs.existsSync(output))throw Error('Pages output directory already exists');
  fs.cpSync(site,output,{recursive:true,filter:source=>{
    const file=path.relative(site,source).split(path.sep).join('/');
    return file!=='data.js'&&!removed.has(file);
  }});
  fs.writeFileSync(path.join(output,'data.js'),sizedCatalog(output,catalog));
}

if(require.main===module){
  const root=path.join(__dirname,'..');
  packagePages(path.join(root,'site'),path.join(root,'_site'));
}
module.exports=packagePages;
module.exports.sizedCatalog=sizedCatalog;
