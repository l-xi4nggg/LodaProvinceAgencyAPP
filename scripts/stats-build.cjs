'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,'stats',file),'utf8');
function html(preview=false){
  const logo=fs.readFileSync(path.join(root,'site/Loda.png')).toString('base64');
  return read('index.html')
    .replace('<!--style-->',()=>'<style>'+read('styles.css')+'</style>')
    .replace('<!--code-->',()=>'<script>const preview='+preview+';\n'+read('dashboard.js')+'</script>')
    .replace('@logo',preview?'data:image/png;base64,'+logo:'https://l-xi4nggg.github.io/LodaProvinceAgencyAPP/Loda.png');
}
if(require.main===module){
  const out=path.join(root,'.local/stats-app');
  fs.mkdirSync(out,{recursive:true});
  for(const name of ['appsscript.json','Server.gs','Reports.gs'])fs.writeFileSync(path.join(out,name),read(name));
  fs.writeFileSync(path.join(out,'Dashboard.html'),html());
}
module.exports=html;
