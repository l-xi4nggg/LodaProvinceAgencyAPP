'use strict';
// Run only against scripts/preview-v2.cjs on loopback. Isolated browser storage,
// no Google requests, no production account, and no uploads.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require(require.resolve('playwright',{paths:[__dirname,path.dirname(process.execPath)]}));
const origin = 'http://127.0.0.1:4390';
const dir = path.resolve(__dirname,'../.local/guide');
const cloud = fs.readFileSync(path.resolve(__dirname,'../site/v2/cloud.js'),'utf8');
async function sampleAccount() {
  let observe,user;
  return {
    watch(fn){observe=fn;fn(null)},
    current:()=>user?.uid,
    async login(){user={uid:'guide-example',displayName:'គណនីឧទាហរណ៍'};await observe(user)},
    connection:()=>({read:async()=>[],commit:async parts=>parts.map(([,rows])=>rows)})
  };
}
async function capture(browser) {
  fs.mkdirSync(dir,{recursive:true});
  const context = await browser.newContext({
    viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,
    acceptDownloads:true,reducedMotion:'reduce',serviceWorkers:'block'
  });
  const targets={}, errors=[];
  // Reuse the same screen when another step points to a different control.
  const reuse={'06':'04b','09':'03','13':'12','15':'14b'};
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    if(url.pathname==='/v2/cloud.js')return route.fulfill({
      contentType:'application/javascript',
      body:sampleAccount.toString()+'\n'+cloud.replace('connect=client','connect=sampleAccount')
    });
    return route.continue();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  const first=selector=>page.locator(selector).first();
  const tap=selector=>first(selector).tap();
  async function go(query=''){
    await page.goto(origin+'/?version=v2&theme=light&lang=km'+query);
    await page.waitForSelector('#fallback[hidden]',{state:'attached'});
    if(await page.locator('#overlay.welcome[open]').count())await tap('#overlay .primary');
    await page.evaluate(()=>document.fonts.ready);
  }
  async function shot(name,...selectors){
    await page.waitForTimeout(380);
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].filter(x=>{
        const r=x.getBoundingClientRect();return r.width&&r.top<innerHeight&&r.bottom>0;
      }).map(x=>x.decode()));
      if(document.documentElement.lang!=='km')throw Error('Expected Khmer');
    });
    targets[name]=[reuse[name]||name];
    for(const selector of selectors){
      const target=first(selector);
      await target.waitFor({state:'visible'});
      const {x,y,width:w,height:h}=await target.boundingBox();
      assert(x>=-1&&y>=-1&&x+w<=391&&y+h<=845, name+' '+selector+' is clipped '+JSON.stringify({x,y,w,h}));
      targets[name].push([x,y,w,h].map(Math.round));
    }
    console.log(name,JSON.stringify(targets[name]));
    if(!reuse[name])await page.screenshot({path:path.join(dir,name+'.jpg'),quality:90,animations:'disabled',caret:'hide'});
  }
  const close=()=>tap('#overlay .dlg-head [data-do=close]');
  const posters='&view=posters&group=L&type=packages';
  await go();
  await tap('#current-lang');
  await shot('01','#current-lang','[data-lang=zh]');
  await tap('[data-lang=km]');
  await shot('02','#bottom [data-go=latest]','.hero-action');
  await go(posters);
  await shot('03','#query','[data-do=filter]:visible');
  await page.evaluate(()=>scrollBy(0,170));
  await shot('04','.cover');
  await tap('.cover');
  await shot('04b','.zoom svg');
  await close();
  await go('&view=posters');
  await shot('05','[data-art=km]','[data-art=zh]');
  await go(posters);
  await tap('.cover');
  await shot('06','#overlay [data-do=quick]');
  const dl=page.waitForEvent('download');
  await tap('#overlay [data-do=quick]');
  assert.equal(await (await dl).failure(),null);
  await close();
  await go('&view=posters&fb=sets&fbLang=km&layout=4');
  await tap('.cover');
  await shot('07','.thumbnails','[data-do=missing]');
  await tap('[data-do=missing]');
  await shot('07b','[data-do=save-set]');
  for(let i=0;i<3;i++){
    const sel='[data-one="'+i+'"]';
    await tap(sel);
    await page.waitForSelector(sel+':disabled');
  }
  await tap('[data-do=back-item]');
  await shot('08','[data-image="3"]','[data-do=missing]');
  await close();
  await go(posters);
  await shot('09','[data-do=multi]:visible');
  await tap('[data-do=multi]:visible');
  for(let i=0;i<2;i++)await page.locator('.pick').nth(i).tap();
  await page.evaluate(()=>scrollBy(0,130));
  await shot('09b','.pick','#multi [data-do=confirm]');
  await tap('#multi [data-do=confirm]');
  await shot('09c','#skip','[data-do=zip]');
  await close();
  await go(posters);
  await page.evaluate(()=>scrollBy(0,150));
  await shot('10','.like','#bottom [data-go=heart]');
  await tap('.like');
  await tap('#bottom [data-go=history]');
  await page.waitForSelector('#toast.show',{state:'hidden'});
  await shot('11','#bottom [data-go=history]','.cover');
  await go('&view=captions');
  await tap('.cover');
  await shot('12','.dlg-foot [data-do=clip]');
  await shot('13','[data-do=published]');
  await close();
  await go();
  await shot('14','#bottom [data-go=account]');
  await tap('.profile');
  await shot('14b','.dlg-foot [data-do=close]');
  await shot('15','[data-do=connect]');
  await tap('[data-do=connect]');
  await page.waitForSelector('[data-do=google]:enabled');
  await shot('15b','[data-do=google]');
  await tap('[data-do=google]');
  await page.waitForSelector('[data-do=merge]');
  await shot('16','[data-do=merge]','[data-do=later]');
  await tap('[data-do=merge]');
  await page.waitForSelector('#toast.show',{state:'hidden'});
  if(!await first('[data-do=logout]').isVisible())await tap('.profile');
  await page.waitForSelector('[data-do=sync]');
  await page.waitForFunction(()=>document.querySelector('[data-sync]')?.innerText.includes('បានធ្វើសមកាលកម្ម'));
  await shot('17','[data-sync]','[data-do=logout]');
  assert.deepEqual(errors,[]);
  const lines=Object.entries(targets).map(([name,row])=>'  '+JSON.stringify(name)+':'+JSON.stringify(row));
  fs.writeFileSync(path.join(dir,'guide-shots.js'),'// Generated by scripts/capture-guide.cjs. Each target is [x,y,width,height] at 390 x 844.\nconst GuideShots={\n'+lines.join(',\n')+'\n};\n');
  console.log('Review the new screens in .local/guide before copying guide-shots.js and its referenced JPGs to site/v2/guide/.');
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{await capture(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
