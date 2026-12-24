'use strict';
// No preview data, cookies or access grants are packaged with the public site.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),local=path.join(root,'.local'),site=path.join(root,'site');
const {range_,dayRecord_,dateKey_}=require('../stats/Reports.gs');
const html=require('./stats-build.cjs');
const random=()=>crypto.randomBytes(32).toString('hex');
function snapshot(period,section,source,items,demo=false){
  const today=source.asOf,range=range_(period,today);
  const result={today,section,period,demo};
  if(demo){
    const day=Math.floor(Date.parse(today)/86400000);
    const rows=range.dates.map((d,i)=>{
      const k=day-Math.floor(Date.parse(d)/86400000),n=(k*17+5)%29;
      return dayRecord_(d,[44+n,76+2*n,216+9*n,20+n,38+2*n,7+n%6]);
    });
    const sum=key=>rows.reduce((n,r)=>n+r[key],0);
    const n=rows.length;
    result.days=rows;
    result.totals=n===1?rows[0]:dayRecord_(null,[65+6*n,sum('visits'),sum('views'),46+4*n,sum('downloads'),11+n]);
    const ids={poster:['S62','S65','S64','S63','S66','S67','S68','S69','S60','S61'],
      set:['E5-05','E5-04','E4-02','E3-03','E5-03','E4-03','E4-05','E3-04','E3-05','E4-01'],
      video:Array.from({length:10},(_,i)=>'V'+(124+i)),guide:['V85','V77','V78','V79','V80','V81','V82','V83','V84','V58']};
    result.items=Object.entries(ids).flatMap(([type,codes],j)=>codes.map((id,i)=>{
      const a=items[type+':'+id];
      const people=Math.round((13-i-j+1)*Math.sqrt(n));
      return a?{...a,people,count:people+Math.round((11-i)*Math.sqrt(n))}:null;
    }).filter(Boolean));
    result.agents=Array.from({length:8},(_,i)=>({alias:'示例代理 '+String(i+1).padStart(2,'0'),active:Math.max(1,n-Math.ceil(i*n/10)),
      downloads:Math.ceil((9-i+(i%3)*2)*Math.sqrt(n)),last:range.dates[n-1-Math.min(n-1,Math.floor(i/3))]+' '+(14-i).toString().padStart(2,'0')+':'+(13+i*6)}));
    return result;
  }
  result.accounts=source.accounts;
  const byDate=new Map(source.days.map(([date,...numbers])=>[date,dayRecord_(date,numbers)]));
  result.days=range.dates.map(date=>byDate.get(date)||{date});
  if(range.dates.length===1)result.totals=result.days[0];
  else if(source.days.every(([date])=>range.dates.includes(date)))result.totals=dayRecord_(null,source.all);
  else throw Error('没有对应日期范围的去重数据');
  result.items=[];result.agents=[];
  return result;
}
function createServer({source,port,grants=local,clock=Date.now}){
  const items=require('./stats-catalog.cjs')(site,JSON.parse(fs.readFileSync(path.join(site,'data.js'),'utf8').trim().slice(14,-1)));
  const pictures=new Set(Object.values(items).map(a=>a.thumb).filter(Boolean));
  const sessions=new Map(),pending=new Map(),host='127.0.0.1:'+port;
  const cookie='LODAStats'+port;
  const grantPath=code=>path.join(grants,'stats-approve-'+code);
  function approve(code){
    const state=pending.get(code);
    if(!state||state.until<clock()||!fs.existsSync(grantPath(code)))return false;
    fs.unlinkSync(grantPath(code));pending.delete(code);
    return true;
  }
  return http.createServer((req,res)=>{
    const send=(code,body='',type='text/plain')=>{
      res.writeHead(code,{'Content-Type':type+'; charset=utf-8'});
      res.end(body);
    };
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none';form-action 'none'");
    try{
      if(req.headers.host!==host || !['GET','POST'].includes(req.method) ||
        (req.headers.origin&&req.headers.origin!=='http://'+host) ||
        (req.headers['sec-fetch-site']==='cross-site'&&req.headers['sec-fetch-mode']!=='navigate'))return send(403);
      const url=new URL(req.url,'http://'+host);
      const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1);
      const issue=(val,ttl)=>res.setHeader('Set-Cookie',cookie+'='+val+'; HttpOnly; SameSite=Lax; Path=/; Max-Age='+ttl);
      const now=clock();
      for(const [key,expiry]of sessions)if(expiry<=now)sessions.delete(key);
      for(const [code,pair]of pending)if(pair.until<=now)pending.delete(code);
      if(req.method==='POST'){
        if(req.headers['x-stats']!=='local')return send(403);
        if(url.pathname==='/lock'){sessions.delete(token);issue('',0);return send(204)}
        if(url.pathname!=='/pair')return send(404);
        const pair=[...pending].find(([,p])=>p.token===token);
        if(!pair)return send(403);
        if(!approve(pair[0]))return send(202);
        const sid=random();sessions.set(sid,now+8*3600000);issue(sid,8*3600);return send(204);
      }
      if(!sessions.has(token)){
        if(url.pathname!=='/')return send(403);
        let info=[...pending].find(([,p])=>p.token===token);
        if(!info){
          if(pending.size>=30)return send(429);
          const key=crypto.randomBytes(5).toString('hex').toUpperCase();
          info=[key,{token:random(),until:now+10*60000}];
          pending.set(...info);issue(info[1].token,600);
        }
        const gate=fs.readFileSync(path.join(root,'stats/gate.html'),'utf8');
        return send(200,gate.replaceAll('@code',info[0]),'text/html');
      }
      if(url.pathname==='/')return send(200,html(true),'text/html');
      if(url.pathname==='/session')return send(204);
      if(url.pathname==='/report'){
        const section=url.searchParams.get('section'),period=url.searchParams.get('period');
        if(!['overview','popular','agents'].includes(section))return send(400);
        const data=snapshot(period,section,source,items,url.searchParams.get('demo')==='1');
        return send(200,JSON.stringify(data),'application/json');
      }
      const thumb=decodeURIComponent(url.pathname.slice(1));
      if(!pictures.has(thumb))return send(404);
      const ext=path.extname(thumb).toLowerCase().slice(1);
      return send(200,fs.readFileSync(path.join(site,thumb)),'image/'+(ext==='jpg'?'jpeg':ext));
    }catch{return send(400)}
  });
}
if(require.main===module){
  if(process.argv[2]==='--allow'){
    const code=process.argv[3];
    if(!/^[A-F0-9]{10}$/.test(code))throw Error('无效配对码');
    fs.writeFileSync(path.join(local,'stats-approve-'+code),'',{flag:'wx',mode:0o600});
  }else{
    const port=Number(process.argv[2]||4392);
    fs.mkdirSync(local,{recursive:true});
    const snapshotFile=path.join(local,'stats-snapshot.json');
    const source=fs.existsSync(snapshotFile)?JSON.parse(fs.readFileSync(snapshotFile,'utf8')):
      {asOf:dateKey_(Date.now()),days:[],all:null};
    createServer({source,port}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
  }
}
module.exports={createServer,snapshot};
