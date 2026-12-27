// The shared gallery and its admin service are independent of the public library.
(() => {
  const view=new URLSearchParams(location.search).get('view');
  if(view!=='shared'&&view!=='admin')return;
  const ui=window.LodaUI;
  const gallery=()=> {
    const url=new URL(sharedGalleryURL,location.href);
    url.searchParams.set('lang',ui.lang);
    url.searchParams.set('theme',ui.theme);
    return url;
  };
  if(view==='admin'){
    const url=gallery();
    url.searchParams.set('view','admin');
    location.replace(url.href);
    return;
  }
  const frame=document.getElementById('sharedFrame');
  const style=()=>{
    document.title='LODA · '+ui.t('shared');
    frame.title=ui.t('shared');
    document.getElementById('openShared').href=gallery().href;
    for(const [id,path] of [['library','./'],['branchSearch','map/'],['freight','freight/']]){
      const url=new URL(path,location.href);
      url.searchParams.set('lang',ui.lang);
      url.searchParams.set('theme',ui.theme);
      document.getElementById(id).href=url.href;
    }
  };
  function sync(){
    const data={type:'loda:preferences',lang:ui.lang,theme:ui.theme};
    function send(win,depth){
      if(depth>3||!win)return;
      try{
        win.postMessage(data,'*');
        for(let i=0;i<win.frames.length;i++)send(win.frames[i],depth+1);
      }catch{}
    }
    send(frame.contentWindow,0);
  }
  document.getElementById('community').onclick=()=>window.scrollTo(0,0);
  window.addEventListener('loda:preferences',()=>{style();sync()});
  frame.onload=sync;
  style();
  const url=gallery();
  url.searchParams.set('embed','1');
  frame.src=url.href;
  document.querySelector('main').hidden=false;
  const analytics=document.createElement('script');
  analytics.src='analytics.js';
  document.head.append(analytics);
  try{
    let session=sessionStorage.getItem('loda:visit');
    if(!session){session=crypto.randomUUID();sessionStorage.setItem('loda:visit',session)}
    const visit=new URL(sharedGalleryURL,location.href);
    visit.searchParams.set('mode','visit');
    visit.searchParams.set('session',session);
    visit.searchParams.set('event',crypto.randomUUID());
    visit.searchParams.set('page','gallery');
    const beacon=document.createElement('script');
    beacon.src=visit.href;
    beacon.onload=beacon.onerror=()=>beacon.remove();
    document.body.append(beacon);
  }catch{}
})();
