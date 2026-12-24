'use strict';
// Local viewport switcher only. Keep this outside site/ and the Pages build.
const http=require('node:http');
const port=4391;
const html=`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LODA · V2 本地验收</title>
<style>
*{box-sizing:border-box}
body{margin:0;display:grid;height:100dvh;grid-template-rows:auto 1fr;overflow:hidden;background:#e6eeeb;color:#143d36;font:14px system-ui,"Microsoft YaHei UI",sans-serif}
header{display:flex;align-items:center;justify-content:space-between;padding:12px clamp(10px,3vw,48px);background:white;border-bottom:1px solid #ceded7;gap:10px;flex-wrap:wrap}
b{font-weight:800;letter-spacing:.04em}
nav{display:flex;padding:4px;background:#eff5f2;border-radius:12px;gap:2px}
button,a{padding:9px clamp(7px,1.2vw,19px);border:0;cursor:pointer;font:inherit;border-radius:9px;color:inherit;background:none;text-decoration:none}
[aria-pressed=true]{color:white;background:#00775d}
a{color:#00755b;font-weight:600}
main{display:grid;place-items:center;overflow:hidden;position:relative;background:radial-gradient(#32645215 .8px,transparent 1px) 0 0/16px 16px}
iframe{border:none;background:white;border-radius:14px;box-shadow:0 16px 60px #153d3921,0 0 0 1px #153d3917;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) scale(var(--fit,1))}
@media(max-width:700px){header{font-size:12px;padding:6px 12px;gap:2px}nav{order:3;width:100%}nav button{flex:1}main{background:#eff4f1}iframe{border-radius:5px}}
</style></head>
<body><header><b>LODA　V2 本地预览</b><nav>
<button data-size="mobile">手机 390</button><button data-size="tablet">平板 820</button><button data-size="desktop">电脑 1440</button>
</nav><a href="http://127.0.0.1:4390/?version=v2" target="_blank" rel="noopener">直接打开 V2 ↗</a></header>
<main><iframe title="LODA 素材库 V2" allow="clipboard-read; clipboard-write; web-share" src="http://127.0.0.1:4390/?version=v2"></iframe></main>
<script>
const frame=document.querySelector('iframe'),box=document.querySelector('main');
const sizes={mobile:[390,844],tablet:[820,1090],desktop:[1440,960]};
function fit(){
 const mode=location.pathname.slice(1).split('.')[0];
 const [w,h]=Object.hasOwn(sizes,mode)?sizes[mode]:sizes.mobile;
 frame.width=w;frame.height=h;
 const edge=box.clientWidth>700?28:0;
 frame.style.setProperty('--fit',Math.min((box.clientWidth-edge)/w,(box.clientHeight-edge)/h,1));
 for(const b of document.querySelectorAll('button'))b.setAttribute('aria-pressed',String(sizes[b.dataset.size][0]===w));
}
for(const b of document.querySelectorAll('button'))b.onclick=()=>{history.replaceState(null,'','/'+b.dataset.size+'.html');fit()};
new ResizeObserver(fit).observe(box);fit();
</script></body></html>`;
http.createServer((req,res)=>{
  if(req.headers.host!=='127.0.0.1:'+port||!['GET','HEAD'].includes(req.method)||!/^\/(?:mobile\.html|tablet\.html|desktop\.html)?$/.test(req.url)){
    res.writeHead(404);res.end();return;
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer',
    'Content-Security-Policy':"default-src 'none'; frame-src http://127.0.0.1:4390; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'"});
  res.end(html);
}).listen(port,'127.0.0.1',()=>console.log('Local viewport previews at http://127.0.0.1:'+port+'/mobile.html'));
