'use strict';
const LibraryGuide=(()=>{
 const labels={
   read:['មគ្គុទ្ទេសក៍រូបភាព','图文教程','Step by step'],
   map:['ផែនទីជំហាន','操作流程图','Flowchart'],
   print:['បោះពុម្ព','打印','Print'],
   previous:['មុន','上一步','Previous'], next:['បន្ទាប់','下一步','Next'],
   finish:['បញ្ចប់','完成','Finish'],
   contents:['មាតិកា','教程目录','Contents'],
   zoom:['ពង្រីករូប','放大截图','Enlarge screen'],
   fit:['បង្រួមរូប','适应屏幕','Fit to screen'],
   full:['មើលទំហំធំ','查看大图','Zoom in'],
   browse:['រកមេឌៀ','查找素材','Find media'],
   download:['ទាញយក','下载素材','Downloads'],
   organize:['រៀបចំ និងបង្ហោះ','收藏与发布','Organize & post'],
   account:['គណនី និងប្រវត្តិ','账号与同步','Account & sync'],
   nextScreen:['មើលរូបបន្ទាប់','看下一张操作图','Next screen'],
   failed:['មិនអាចផ្ទុករូបបានទេ។ សូមព្យាយាមម្ដងទៀត។','截图加载失败，请重新尝试打印。','A screen failed to load. Please try printing again.'],
   screen:['អេក្រង់ទូរសព្ទជាភាសាខ្មែរ','柬文手机界面','Khmer mobile screen']
 };
 const sections={0:'browse',5:'download',9:'organize',13:'account'};
 const count=GuideSteps.length;
 const local=values=>values[{km:0,zh:1,en:2}[LodaLocale.lang]??0];
 const label=k=>local(labels[k]);
 const number=i=>String(i+1).padStart(2,'0');
 const parse=value=>value==='map'?'map':/^\d{1,2}$/.test(value)&&+value>=1&&+value<=count?+value-1:0;
 const key=i=>i==='map'?'map':number(i);
 const name=i=>local(GuideSteps[i].title);
 const stepTitle=i=>number(i)+' · '+name(i);
 const stepButton=(i,text,cls='')=>`<button class="${cls}" data-lesson="${key(i)}">${text}</button>`;
 function tools(i,last=0){
   const map=i==='map';
   return `<div class="manual-tools"><div>
    <button data-lesson="${map?key(last):key(i)}" aria-pressed="${!map}">${icon('guide',17)}${label('read')}</button>
    <button data-lesson="map" aria-pressed="${map}">${icon('select',17)}${label('map')}</button>
   </div><button class="guide-print secondary" data-do="print-guide">${icon('print',17)}${label('print')}</button></div>`;
 }

 // Arrows end just outside the measured tap target. A white halo keeps them
 // visible over both dark text and full-colour thumbnails at every zoom level.
 function mark([x,y,w,h],[cx,cy],n){
   const dx=Math.max(x,Math.min(x+w,cx))-cx,dy=Math.max(y,Math.min(y+h,cy))-cy;
   const degrees=Math.atan2(dy,dx)*180/Math.PI,tip=Math.hypot(dx,dy)-6;
   const path=`M16 0H${tip}m-12 -10L${tip} 0l-12 10`;
   return `<g fill="#d9351e" stroke="white">
     <rect x="${x+1.5}" y="${y+1.5}" width="${w-3}" height="${h-3}" rx="${Math.min(10,h/2)}" stroke-width="6" fill="none"/>
     <rect x="${x+1.5}" y="${y+1.5}" width="${w-3}" height="${h-3}" rx="${Math.min(10,h/2)}" stroke="#e03a23" stroke-width="3" fill="none"/>
     <g transform="translate(${cx} ${cy}) rotate(${degrees})" stroke-linejoin="round" stroke-linecap="round" fill="none">
       <path d="${path}" stroke-width="10"/><path d="${path}" stroke="#d9351e" stroke-width="6"/>
     </g>
     <circle cx="${cx}" cy="${cy}" r="20" stroke-width="3"/>
     <text x="${cx}" y="${cy+8}" font-family="Arial,sans-serif" font-size="24" font-weight="bold" fill="white" stroke="none" text-anchor="middle">${n}</text>
   </g>`;
 }
 function picture(frame,first){
   const [file,...targets]=GuideShots[frame.shot];
   return `<svg class="guide-picture" viewBox="0 0 390 844" aria-hidden="true">
     <image href="v2/guide/${file}.jpg" width="390" height="844"/>
     ${frame.notes.map((note,j)=>mark(targets[j],note,first+j)).join('')}
   </svg>`;
 }
 function slides(step){
   let start=1;
   return step.frames.map((frame,i)=>{
     const n=start;start+=frame.notes.length;
     return `<section class="guide-slide">
       <div class="shot-stage">
        <button class="guide-image" data-shot="${i}" aria-label="${label('zoom')} · ${label('screen')} ${i+1}">
          ${picture(frame,n)}<span>${icon('zoom',15)}${label('zoom')}</span>
        </button>
       </div>
       <div class="guide-notes">
         ${frame.notes.map((note,j)=>`<p><b>${n+j}</b><span>${local(note[2])}</span></p>`).join('')}
         ${i===step.frames.length-1?`<aside>${icon('info',18)}<span>${local(step.tip)}</span></aside>`:
           `<button class="next-screen" data-next-screen="${i+1}">${label('nextScreen')} · ${i+2}/${step.frames.length}${icon('right',16)}</button>`}
       </div>
     </section>`;
   }).join('');
 }
 function contents(i){
   return `<nav class="chapter-nav" aria-label="${label('contents')}">${GuideSteps.map((_,k)=>
     (sections[k]?`<h3>${label(sections[k])}</h3>`:'')+
     `<button data-lesson="${number(k)}" ${i===k?'aria-current="step"':''}><b>${number(k)}</b>${name(k)}</button>`
   ).join('')}</nav>`;
 }
 function chapter(i){
   const run=`<button class="practice-link" data-try="${i}">${LodaLocale.t('试一试')}${icon('arrow',16)}</button>`;
   const prev=i>0?stepButton(i-1,icon('left',17)+label('previous'),'secondary'):stepButton('map',icon('select',16)+label('map'),'secondary');
   const next=i<count-1?stepButton(i+1,label('next')+icon('right',17),'primary'):`<button class="primary" data-do="learn">${label('finish')}${icon('check',17)}</button>`;
   return `<div class="manual-layout">
     ${contents(i)}
     <div class="guide-main">
       <label class="jump-step"><select id="jump-lesson" aria-label="${label('contents')}">${GuideSteps.map((s,k)=>`<option value="${number(k)}" ${i===k?'selected':''}>${stepTitle(k)}</option>`).join('')}</select><span>${i+1} / ${count}</span>${icon('right',16)}</label>
       <article class="manual-chapter">
         <div class="chapter-heading"><h1 tabindex="-1"><span>${number(i)}</span>${name(i)}</h1>${run}</div>
         <progress max="${count}" value="${i+1}" aria-label="${label('read')}"></progress>
         ${slides(GuideSteps[i])}
       </article>
       <div class="guide-pager">${prev}${run}<span>${number(i)} / ${count}</span>${next}</div>
     </div>
   </div>`;
 }
 function printPages(){
   return GuideSteps.map((step,i)=>`<article class="print-step">
     <header>LODA · ${label('read')} <span>${number(i)} / ${count}</span></header>
     <h1>${stepTitle(i)}</h1>
     <div class="sheets" data-size="${step.frames.length}">${slides(step)}</div>
   </article>`).join('');
 }
 return {parse,key,tools,chapter,stepTitle,count,label,printPages};
})();
