'use strict';
// Keep source files and their codes for import deduplication. The website gets
// only local previews and files that aren't routed to verified external storage.
const fs=require('node:fs');
const path=require('node:path');
const {isPublished}=require('../site/v2/catalog.js');

// Published media must have verified routes. A missed upload must not silently
// put originals back into the Pages artifact, even if the batch is small.
function requireRoutes(catalog,sets,hosted){
  const files=catalog.media.filter(m=>!m.deleted&&(m.video?m.category==='Video':m.category!=='Agency Profile'));
  for(const set of sets)files.push(...set.images,set.fixed);
  for(const f of files)if(!hosted.has(f.url))throw Error('Missing verified media route: '+f.url);
}

// Calculate sizes in the serving/packaging step, not in the source catalog.
function sizedCatalog(site,catalog){
  for(const item of catalog.media){
    if(!item.deleted&&item.url.startsWith('media/'))item.bytes=fs.statSync(path.join(site,item.url)).size;
  }
  return 'const catalog='+JSON.stringify(catalog)+';\n';
}

function packagePages(site,output,manifest,videoManifest){
  const data=fs.readFileSync(path.join(site,'data.js'),'utf8').trim();
  const catalog=JSON.parse(data.slice('const catalog='.length,-1));
  if(fs.existsSync(output))throw Error('Pages output directory already exists');
  const images=require('./pages-images.cjs');
  const hasSets=fs.existsSync(path.join(site,'facebook-data.js'));
  const sets=hasSets?images.setsFor(site):[];
  const routes=manifest??(hasSets?require('./pages-images.json'):{files:{},mirrors:{}});
  const hosted=images.attach(site,catalog,sets,routes);
  const production=fs.existsSync(path.join(site,'v2/index.html'));
  const clips=videoManifest??(production?require('./pages-videos.json'):{});
  for(const key of require('./pages-videos.cjs').attach(site,catalog,clips))hosted.add(key);
  if(production)requireRoutes(catalog,sets,hosted);
  // The storage manifest also covers archived originals. Check it before
  // excluding withdrawn cards, their thumbnails and set previews from Pages.
  const liveSets=sets.filter(isPublished);
  const removed=new Set();
  const retain=new Set();
  for(const item of [...catalog.media,...sets]){
    const paths=isPublished(item)?retain:removed;
    for(const file of item.images?[...item.images,item.fixed]:[item]){
      for(const key of [file.url,file.thumbnail,file.poster])if(key)paths.add(key);
    }
  }
  for(const key of retain)removed.delete(key);
  catalog.media=catalog.media.filter(isPublished);
  const retired=new Set(['app.js','batch.js','batch.css','batch-zip.js','facebook.js','facebook.css']);
  fs.cpSync(site,output,{recursive:true,filter:source=>{
    const file=path.relative(site,source).split(path.sep).join('/');
    return file!=='data.js'&&!retired.has(file)&&!removed.has(file)&&!hosted.has(file);
  }});
  if(hasSets)fs.writeFileSync(path.join(output,'facebook-data.js'),'window.LodaPhotoSets = '+JSON.stringify(liveSets)+';\n');
  if(fs.existsSync(path.join(output,'v2/index.html'))){
    const captions=JSON.parse(fs.readFileSync(path.join(site,'captions.js'),'utf8').trim().split(/=\s*(?=\[)/,2)[1].slice(0,-1));
    fs.writeFileSync(path.join(output,'captions.js'),'const captionLibrary = '+JSON.stringify(captions.filter(isPublished))+';\n');
    const generated=require('./library-index.cjs').build(site,catalog);
    fs.writeFileSync(path.join(output,'v2/files.js'),generated);
    const items=require('./stats-catalog.cjs')(site,catalog);
    fs.writeFileSync(path.join(output,'v2/public-items.json'),JSON.stringify(items));
    // Keep the entry switch and the V2 catalog, file index and client in the same release.
    if(/^[0-9a-f]{40}$/.test(process.env.GITHUB_SHA||'')){
      const stamp='?v='+process.env.GITHUB_SHA;
      for(const page of ['index.html','v2/index.html']){
        const filename=path.join(output,page);
        let html=fs.readFileSync(filename,'utf8');
        const assets=/(?:src|href)="[\w./-]+\.(?:js|css)(?=")/g;
        fs.writeFileSync(filename,html.replace(assets,match=>match+stamp));
      }
    }
  }
  fs.writeFileSync(path.join(output,'data.js'),sizedCatalog(site,catalog));
  if(production){
    const bytes=fs.readdirSync(output,{recursive:true}).reduce((n,file)=>{
      const stat=fs.statSync(path.join(output,file));
      return n+(stat.isFile()?stat.size:0);
    },0);
    console.log('GitHub Pages published bytes:',bytes);
    if(bytes>=1_000_000_000)throw Error('Pages bundle exceeds target. Verify new media routes before deploying.');
    if(bytes>950_000_000)console.warn('Less than 50 MB remaining in the Pages bundle');
  }
}

if(require.main===module){
  const root=path.join(__dirname,'..');
  packagePages(path.join(root,'site'),path.join(root,'_site'));
}
module.exports=packagePages;
module.exports.sizedCatalog=sizedCatalog;
module.exports.requireRoutes=requireRoutes;
