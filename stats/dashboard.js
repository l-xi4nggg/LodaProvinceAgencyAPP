'use strict';
(()=>{
const $=s=>document.querySelector(s);
const paths={
 eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 hide:'M3 3l18 18M9.5 5.4A10 10 0 0 1 12 5c6.5 0 10 7 10 7a22 22 0 0 1-3 4M6 7a20 20 0 0 0-4 5s3.5 7 10 7a10 10 0 0 0 5-1.4M10 10a3 3 0 0 0 4 4',
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 download:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
 bars:'M4 20V9h3v11zM11 20V4h3v16zM18 20v-7h3v7z',
 table:'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',
 trend:'M3 17l6-6 4 4 8-10m-6 0h6v6',
 group:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M9 3a4 4 0 1 0 .01 8A4 4 0 0 0 9 3M16 4a4 4 0 0 1 0 7.5M18 14a5 5 0 0 1 4 5v2',
 login:'M13 21H5l.1-2a6 6 0 0 1 6-5H13M11 3a4 4 0 1 0 .01 8A4 4 0 0 0 11 3M15 17l2 2 5-6',
 shield:'M12 2 3.8 5v7q.5 6 8.2 10 7.7-4 8.2-10V5zM8.5 12l2.5 2.5 4.5-5',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.1',
 date:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4',
 close:'M6 6l12 12M18 6 6 18',arrow:'M5 12h14m-5-5 5 5-5 5',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 image:'M3 4h18v16H3zM3 18l6-7 5 5 2-3 5 5M15 8h1',
 empty:'M4 20V4M4 20h16M8 15l4-5 3 2 5-7'
};
const icon=(k,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const fmt=n=>Number.isFinite(n)?n.toLocaleString('zh-CN'):'—';
const pages={overview:['数据概览','home'],popular:['热门素材','bars'],agents:['代理活跃度','group'],daily:['每日明细','table']};
const periods={today:'今天',yesterday:'昨天',week:'近 7 天',month:'近 30 天'};
const types={all:'全部',poster:'海报',set:'Facebook 组图',video:'视频',guide:'使用教程'};
const measures={visitors:'访客人数',visits:'访问次数',views:'浏览量',downloaders:'下载人数',downloads:'下载次数',logins:'登录人数'};
const colors=['#00856c','#e58534'];
const series={traffic:['visits','downloads'],people:['visitors','downloaders'],views:['views']};
let tab='overview',period='week',kind='all',chart='traffic',demo=false,seq=0,data,downloadRows=[],agentSort='active';
const cache=new Map();
function request(section){
  if(preview)return fetch('/report?'+new URLSearchParams({section,period,demo:demo?'1':'0'})).then(r=>{
    if(r.status===403)location.reload();
    if(!r.ok)throw Error();
    return r.json();
  });
  return new Promise((resolve,reject)=>google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).readStats(period,section));
}
function buttons(values,key,selected){
  return Object.entries(values).map(([id,v])=>`<button data-${key}="${id}" aria-pressed="${id===selected}">${Array.isArray(v)?icon(v[1],20)+v[0]:v}</button>`).join('');
}
for(const node of document.querySelectorAll('[data-icon]'))node.outerHTML=icon(node.dataset.icon);
const surface=$('#main');
function toolbar(){
  $('#nav').innerHTML=buttons(pages,'tab',tab);
  $('#period').innerHTML=buttons(periods,'period',period);
  $('#title').textContent=pages[tab][0];
  $('#source').textContent=preview?(demo?'演示模式':'本地快照'):'管理员专用';
  $('#demo').hidden=!preview;
  $('#demo').textContent=demo?'返回真实快照':'查看演示';
  $('#banner').hidden=!demo;
  $('#banner').textContent=demo?'演示数据 · 排名、代号和次数均为模拟，素材封面来自现有素材库。':'';
  document.body.classList.toggle('demo',demo);
  $('#lock').hidden=$('#lockMini').hidden=!preview;
  $('#privacy').textContent=preview?'本机已授权':'仅限本人查看';
}
async function load(){
  hideEmail();
  const current=++seq,section=tab==='daily'?'overview':tab,key=[demo,section,period].join('.');
  toolbar();
  $('#dates').textContent='';$('#stamp').textContent='';
  $('#export').disabled=true;
  surface.innerHTML='<div class="panel placeholder" role="status">正在读取报表…</div>';
  try{
    const existing=cache.get(key);
    const fresh=existing&&Date.now()-existing.at<300000&&
      (preview||existing.value.today===new Date(Date.now()+25200000).toISOString().slice(0,10));
    const response=fresh?existing.value:await request(section);
    if(current!==seq)return;
    if(!fresh)cache.set(key,{at:Date.now(),value:response});
    data=response;
    const end=Date.parse(data.today+'T00:00:00Z')-(period==='yesterday'?86400000:0);
    const date=ms=>new Date(ms).toISOString().slice(0,10).replaceAll('-','.');
    const first=period==='week'?6:period==='month'?29:0;
    $('#dates').innerHTML=icon('date',15)+(first?date(end-first*86400000)+' – ':'')+date(end)+'<span>柬埔寨时间</span>';
    $('#stamp').textContent=demo?'演示模式 · 不计入真实统计':preview?
      '数据来自 GA4 报表快照 · '+data.today+' · 当日数据未完结':
      '报表读取于 '+new Date(data.asOf+25200000).toISOString().slice(0,16).replace('T',' ')+' · 数据可能延迟';
    draw();
  }catch{
    if(current!==seq)return;
    surface.innerHTML='<div class="panel placeholder">暂时无法获取完整数据。请检查管理员权限、指标设置及免费配额。<button data-retry>重新读取</button></div>';
  }
}
function cards(){
  const m=data.totals;
  const defs=[
    ['visitors','group','周期内去重访客'],
    ['visits','trend',m.views==null?'会话开始次数':`共浏览 ${fmt(m.views)} 次`],
    ['downloads','download',m.downloaders==null?'发起下载的次数':`${fmt(m.downloaders)} 人发起下载`],
    ['logins','login',m.logins!=null?'主动登录的用户':data.accounts!=null?`已有 ${fmt(data.accounts)} 个 Google 账号`:'暂无主动登录记录']
  ];
  return `<div class="cards">${defs.map(([key,s,note])=>`<section class="panel metric ${key}">
    <div class="metric-name">${measures[key]}<span>${icon(s,20)}</span></div>
    <b>${fmt(m[key])}</b><small>${note}</small></section>`).join('')}</div>`;
}
function ratio(){
  const {visitors,downloaders,downloads}=data.totals;
  const valid=visitors>0&&downloaders!=null&&downloaders<=visitors;
  const pct=valid?(100*downloaders/visitors).toFixed(1).replace(/\.0$/,''):'—';
  const dot=(key,n,c)=>`<div class="keyline"><span><i class="dot" style="background:${c}"></i>${key}</span><b>${fmt(n)} 人</b></div>`;
  return `<section class="panel ratio"><div class="line"><h2>访客下载率</h2><button data-help aria-label="下载率说明">${icon('help',17)}</button></div>
    <div class="donut" style="--pct:${valid?pct:0}%"><div><b>${pct}${valid?'<em>%</em>':''}</b><small>下载占比</small></div></div>
    ${dot('已发起下载',downloaders,'#00856c')+dot('未发起下载',valid?visitors-downloaders:null,'#dcebe7')}
    <div class="per">下载用户人均发起 <b>${downloaders?Number((downloads/downloaders).toFixed(1)):'—'}</b> 次</div></section>`;
}
function trend(){
  const keys=series[chart];
  return `<section class="panel trend"><div class="line"><h2>使用趋势</h2><div class="segments mini">${buttons({traffic:'次数',people:'人数',views:'浏览量'},'chart',chart)}</div></div>
  <div class="legend">${keys.map((k,j)=>`<span><i class="dot" style="background:${colors[j]}"></i>${measures[k]}</span>`).join('')}</div>
  <div id="plot"></div></section>`;
}
function drawPlot(){
  const box=$('#plot');if(!box||!data.days)return;
  const keys=series[chart],days=data.days,points=days.length;
  const w=box.clientWidth,h=box.clientHeight,left=33,right=w-22,top=15,bottom=h-30;
  if(w<100)return;
  const has=days.filter(d=>keys.some(k=>d[k]!=null));
  if(!has.length){box.innerHTML='<div class="nochart">所选日期没有可用记录</div>';return}
  const max=Math.max(1,...has.flatMap(d=>keys.map(k=>d[k]||0)));
  const power=10**Math.floor(Math.log10(max/4));
  const step=Math.ceil([1,2,2.5,4,5,8,10].find(x=>x*power>=max/4)*power);
  const x=i=>points===1?(right+left)/2:left+i*(right-left)/(points-1);
  const y=n=>bottom-n*(bottom-top)/(4*step);
  let svg='';
  for(let i=0;i<=4;i++)svg+=`<path d="M${left} ${y(i*step)}H${right}" stroke="#e2ebe9" stroke-dasharray="${i?'4 4':'0'}"/><text x="${left-10}" text-anchor="end" y="${y(i*step)+4}">${i*step}</text>`;
  const spacing=Math.max(1,Math.ceil(49*(points-1)/(right-left)));
  for(let i=0;i<points;i++)if(i===points-1||i%spacing===0&&points-1-i>=spacing)
    svg+=`<text text-anchor="middle" x="${x(i)}" y="${bottom+21}">${days[i].date.slice(5).replace('-','/')}</text>`;
  const first=days.indexOf(has[0]);
  if(first>0){
    const space=x(first)-left;
    svg+=`<path d="M${left} ${top}H${x(first)}V${bottom}H${left}Z" fill="#f2f6f5" opacity=".6"/>`;
    if(space>86)svg+=`<text x="${left+space/2}" y="${(top+bottom)/2}" text-anchor="middle">暂无记录</text>`;
  }
  keys.forEach((key,j)=>{
    const color=colors[j];let part=[];
    function stroke(){
      if(!part.length)return;
      const path='M'+part.map(i=>x(i)+' '+y(days[i][key])).join('L');
      if(!j)svg+=`<defs><linearGradient id="light${part[0]}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${color}" stop-opacity=".16"/><stop offset="1" stop-color="${color}" stop-opacity=".01"/></linearGradient></defs><path d="${path}V${bottom}H${x(part[0])}Z" fill="url(#light${part[0]})"/>`;
      svg+=`<path d="${path}" stroke="${color}" stroke-width="2.6" stroke-linejoin="round" fill="none"/>`;
      part=[];
    }
    days.forEach((d,i)=>{if(d[key]!=null)part.push(i);else stroke()});stroke();
    days.forEach((d,i)=>{
      if(d[key]==null)return;
      const cx=x(i),cy=y(d[key]);
      if(points<=10||i===points-1)svg+=`<circle cx="${cx}" cy="${cy}" r="4.2" fill="white" stroke="${color}" stroke-width="2.5"/>`;
      if(points<=7&&w>380&&(j===0||Math.abs(y(d[keys[0]])-cy)>25)){
        const below=j&&d[keys[0]]>d[key]&&cy+20<bottom;
        svg+=`<text text-anchor="middle" x="${cx}" y="${cy+(below?19:-10)}" style="fill:${color};font-weight:650">${d[key]}</text>`;
      }
    });
  });
  box.innerHTML=`<svg width="${w}" height="${h}" aria-hidden="true">${svg}</svg><div class="tip" hidden></div>`;
  const tip=box.querySelector('.tip');
  function point(i){
    const row=days[i];
    tip.textContent=row.date+'\n'+keys.map(k=>measures[k]+'  '+fmt(row[k])).join('\n');
    tip.hidden=false;tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(i)-tip.offsetWidth/2))+'px';
  }
  box.onpointermove=e=>point(Math.min(points-1,Math.max(0,Math.round((e.clientX-box.getBoundingClientRect().left-left)*(points-1)/(right-left)))));
  box.onpointerdown=box.onpointermove;box.onpointerleave=()=>tip.hidden=true;
}
function daily(){
  const keys=Object.keys(measures),days=[...data.days].reverse();
  const rows=days.filter(d=>d.views!=null||d.visits!=null);
  const titles=['日期',...Object.values(measures)];
  const asRow=d=>[d.date,...keys.map(k=>d[k]??'')];
  downloadRows=rows.length?[titles,...days.map(asRow)]:[];
  const short=tab==='overview';
  return `<section class="panel daily"><div class="line"><h2>每日明细</h2>${short?`<button class="sub" data-tab="daily">查看明细 ${icon('arrow',15)}</button>`:'<button class="sub" data-help>指标说明</button>'}</div>
    <div class="scroll"><table><thead><tr>${titles.map(t=>`<th>${t}</th>`).join('')}</tr></thead>
    <tbody>${(short?days.slice(0,5):days).map(d=>`<tr><td>${d.date}${d.date===data.today?'<span class="tag">今天</span>':''}</td>${keys.map(k=>`<td>${fmt(d[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="note">「—」表示暂无记录。${short?'':'跨日人数按所选时段去重，请以概览为准。'}</p></section>`;
}
function empty(section){
  const hot=section==='popular';
  return `<div class="empty"><span>${icon(hot?'bars':'group',26)}</span><h3>${hot?'暂无可排名的素材':'暂无代理活跃记录'}</h3>
  <p>${hot?'按素材编号采集后，这里将显示下载人数最多的海报、组图和视频。历史下载无法拆分到具体素材。':'登录后默认统计活跃度。游客和已关闭统计的设备不会产生新记录。'}</p>
  ${preview?'<button class="export" data-show-demo>查看演示排行</button>':''}</div>`;
}
function popular(){
  const list=data.items.filter(i=>kind==='all'||kind===i.type).sort((a,b)=>b.people-a.people||b.count-a.count||a.id.localeCompare(b.id)).slice(0,10);
  downloadRows=list.length?[['排名','编号','素材','类型','下载人数','下载次数'],...list.map((a,i)=>[i+1,a.id,a.title,types[a.type],a.people,a.count])]:[];
  const path=preview?'/':'https://l-xi4nggg.github.io/LodaProvinceAgencyAPP/';
  return `<section class="panel ranking"><div class="line"><h2>下载人数前 10 名</h2><button data-help aria-label="排名规则">${icon('help')}</button></div>
  <div class="filters">${buttons(types,'kind',kind)}</div>
  ${list.length?`<div class="rank-row caption"><span>#</span><span>素材</span><span>下载人数</span><span>下载次数</span></div>`+list.map((a,i)=>`<div class="rank-row"><span class="place">${i+1}</span>
    <div class="item">${a.thumb&&/^media\/[\w/-][\w /.\\-]*\.(?:webp|jpe?g|png)$/i.test(a.thumb)&&!a.thumb.includes('..')?`<img loading="lazy" alt="" src="${path+esc(a.thumb)}">`:icon('image')}<div><strong>${esc(a.title)}</strong><small>${esc(a.id)} · ${types[a.type]}</small></div></div>
    <div class="bar"><span><i style="width:${100*a.people/Math.max(1,list[0].people)}%"></i></span><b>${fmt(a.people)}</b></div><span>${fmt(a.count)}</span></div>`).join(''):empty('popular')}
    <p class="note">以发起下载的人数排名。一次下载整套组图只算一次。</p></section>`;
}
let openEmail=null;
function hideEmail(){
  if(!openEmail)return;
  const {button,mask,timer}=openEmail;
  openEmail=null;
  clearTimeout(timer);
  button.innerHTML='<bdi>'+esc(mask)+'</bdi>'+icon('eye',16);
  button.title='查看完整邮箱';
  button.setAttribute('aria-label',button.title);
  button.setAttribute('aria-expanded','false');
  button.removeAttribute('aria-busy');
}
async function toggleEmail(button){
  const same=openEmail?.button===button;
  hideEmail();
  if(same||preview||tab!=='agents')return;
  const alias=button.dataset.email;
  const mask=data.agents.find(a=>a.alias===alias)?.maskedEmail;
  if(!mask)return;
  const pending=openEmail={button,mask};
  button.setAttribute('aria-busy','true');
  button.textContent='读取中…';
  try{
    const email=await new Promise((resolve,reject)=>google.script.run
      .withSuccessHandler(resolve).withFailureHandler(reject).readAgentEmail(period,alias));
    if(openEmail!==pending||!button.isConnected)return;
    if(document.hidden)return hideEmail();
    button.innerHTML='<bdi>'+esc(email)+'</bdi>'+icon('hide',16);
    button.title='隐藏邮箱';
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-expanded','true');
    button.removeAttribute('aria-busy');
    pending.timer=setTimeout(hideEmail,30000);
  }catch{
    if(openEmail!==pending)return;
    button.removeAttribute('aria-busy');
    button.textContent='读取失败，请刷新后重试';
    pending.timer=setTimeout(hideEmail,4000);
  }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hideEmail()});
window.addEventListener('pagehide',hideEmail);
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideEmail()});
function agents(){
  const rows=[...data.agents].sort((a,b)=>b[agentSort]-a[agentSort]||b.last.localeCompare(a.last));
  const hdr=['代理代号','活跃天数','下载次数','最近活动时间'];
  downloadRows=rows.length?[hdr,...rows.map(a=>[a.alias,a.active,a.downloads,a.last])]:[];
  const email=a=>a.maskedEmail&&!preview?`<button class="agent-email" type="button" data-email="${esc(a.alias)}" aria-label="查看完整邮箱" aria-expanded="false" title="查看完整邮箱"><bdi>${esc(a.maskedEmail)}</bdi>${icon('eye',16)}</button>`:'—';
  return `<section class="panel agents"><div class="line"><h2>代理使用排行</h2><div class="segments mini">${buttons({active:'按天数',downloads:'按下载'},'order',agentSort)}</div></div>
  ${data.profilesUnavailable?'<p class="account-note" role="status">暂时无法读取 Google 资料，当前仅显示代理代号。</p>':''}
  ${data.accounts!=null?`<p class="account-note">快照中共有 ${data.accounts} 个 Google 账号，可能包含测试账号。登录不代表已参与统计。</p>`:''}
  ${rows.length?`<div class="scroll"><table><thead><tr>${['Google 昵称 / 代理代号','邮箱',...hdr.slice(1)].map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(a=>`<tr><td><strong><bdi>${esc(a.name||a.alias)}</bdi></strong>${a.name?`<small>${esc(a.alias)}</small>`:''}</td><td>${email(a)}</td><td data-label="活跃天数">${a.active}</td><td data-label="下载次数">${a.downloads}</td><td data-label="最近活动时间">${esc(a.last)}</td></tr>`).join('')}</tbody></table></div>`:empty('agents')}
  <p class="note">仅统计近 30 天内已开启统计的活动。点击邮箱可查看完整地址，30 秒后自动隐藏。导出的 CSV 只保留代号和统计数字。</p></section>`;
}
function draw(){
  hideEmail();
  surface.innerHTML=tab==='overview'?cards()+`<div class="charts">${trend()}${ratio()}</div>`+daily():tab==='daily'?daily():tab==='popular'?popular():agents();
  $('#export').disabled=!downloadRows.length;
  drawPlot();
}
function csv(){
  if(!downloadRows.length)return;
  const field=v=>'"'+String(v).replace(/^\s*[=+@-]/,s=>"'"+s).replaceAll('"','""')+'"';
  const text=(demo?'演示数据，非实际统计\r\n':'')+downloadRows.map(r=>r.map(field).join(',')).join('\r\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'}));
  link.download=(demo?'演示-':'')+'LODA-'+pages[tab][0]+'-'+periods[period]+'-'+data.today+'.csv';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.email)return toggleEmail(b);
 hideEmail();
 if(d.tab){tab=d.tab;window.scrollTo(0,0);return load()}
 if(d.period){period=d.period;return load()}
 if(d.chart){chart=d.chart;return draw()}
 if(d.kind){kind=d.kind;return draw()}
 if(d.order){agentSort=d.order;return draw()}
 if('help'in d)return $('#guide').showModal();
 if('retry'in d)return load();
 if(b.id==='close')return $('#guide').close();
 if(b.id==='export')return csv();
 if(preview&&(b.id==='demo'||'showDemo'in d)){demo=!demo;return load()}
 if(preview&&['lock','lockMini'].includes(b.id)){
    cache.clear();surface.replaceChildren();downloadRows=[];
    try{await fetch('/lock',{method:'POST',headers:{'X-Stats':'local'}})}finally{location.replace('/')}
 }
});
window.addEventListener('resize',drawPlot);
window.addEventListener('pageshow',e=>{if(e.persisted&&preview)location.reload()});
if(preview){
  const verify=async()=>{
    try{if((await fetch('/session')).status===204)return}catch{}
    document.body.replaceChildren();location.reload();
  };
  window.addEventListener('focus',verify);
  setInterval(verify,60000);
}
load();
})();
