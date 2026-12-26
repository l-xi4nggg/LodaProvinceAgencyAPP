(function(){
 'use strict';
 // Each entry follows the language selector order: Khmer, English, Chinese.
 const strings={
  "library":["បណ្ណាល័យមេឌៀ","Media library","素材库"],
  "directory":["ទីតាំងភ្នាក់ងារ","Agency locations","网点位置"],
  "shared":["ចែករំលែកមេឌៀ","Community media","共享素材"],
  "admin":["ផ្ទាំង Admin","Admin","管理后台"],
  "brand":["ភ្នាក់ងារខេត្ត","Province agencies","外省代理"],
  "libraryTitle":["បណ្ណាល័យរូបភាព និងវីដេអូ","Your LODA media library","图片与视频素材库"],
  "libraryIntro":["រូបភាព និងវីដេអូសម្រាប់ភ្នាក់ងារឡូដា។ ជ្រើសរើស ទាញយក និងចែករំលែកបានភ្លាមៗ។","Images and videos for LODA agencies. Find, download and share in a few clicks.","查找代理头像、宣传海报、视频和文案，随时下载、复制或分享。"],
  "directoryTitle":["ស្វែងរកភ្នាក់ងារនៅជិតអ្នក","Find your local LODA agency","查找附近的 LODA 网点"],
  "directoryIntro":["ស្វែងរកតាមខេត្ត ឈ្មោះ កូដ ឬអ្នកលក់ ហើយបើកទីតាំងជាមួយផែនទី។","Search by province, name, code or salesperson, then open the location on a map.","按省份、名称、仓库编码或业务员搜索，在地图上查看位置。"],
  "searchMedia":["ស្វែងរកឈ្មោះរូបភាព ឬវីដេអូ…","Search images or videos…","搜索素材名称或编号…"],
  "searchBranch":["ស្វែងរកឈ្មោះ កូដ ទីតាំង ឬអ្នកលក់…","Search name, code, location or salesperson…","搜索名称、编码、位置或业务员…"],
  "Agency Profile":["ប្រូហ្វាល់ភ្នាក់ងារ","Agency profiles","网点头像"],
  "Content Poster":["រូបភាពសម្រាប់ផុស","Content posters","海报"],
  "Facebook Cover":["រូបគម្រប Facebook","Facebook Cover","Facebook Cover"],
  "មុខទំនិញដែលអាចផុស":["រូបភាពទំនិញ","Product images","产品图片"],
  "Video":["វីដេអូ","Videos","视频"],
  "Video ការប្រើប្រាស់ APP LODA":["វីដេអូណែនាំ","App tutorials","使用教程"],
  "all":["ទាំងអស់","All","全部"],
  "allProvinces":["ខេត្តទាំងអស់","All provinces","全部省份"],
  "province":["ខេត្ត / រាជធានី","Province / city","省份 / 城市"],
  "download":["ទាញយក","Download","下载"],
  "share":["ចែករំលែក","Share","分享"],
  "copied":["បានចម្លងតំណ","Link copied","链接已复制"],
  "more":["បង្ហាញបន្ថែម","Load more","加载更多"],
  "results":["លទ្ធផល","results","条结果"],
  "noResults":["មិនមានលទ្ធផលត្រូវនឹងការស្វែងរកនេះទេ។","No results match your search.","未找到匹配的内容，请试试其它关键词。"],
  "phone":["ទូរស័ព្ទ","Phone","电话"],
  "salesperson":["អ្នកលក់","Salesperson","业务员"],
  "openMap":["បើក Google Maps","Open Google Maps","打开 Google 地图"],
  "networkMap":["ផែនទីបណ្ដាញ LODA","LODA network map","LODA 网点地图"],
  "mapHint":["ជ្រើសរើសភ្នាក់ងារពីបញ្ជីដើម្បីមើលព័ត៌មាន។ ផែនទីបណ្ដាញដើម និងទិន្នន័យក្នុងកម្មវិធីអាចមានពេលអាប់ដេតខុសគ្នា។","Select an agency to see details. The original network map and this directory may update at different times.","从列表中选择网点查看详情。原网点地图与本站目录的更新时间可能不同。"],
  "map":["ផែនទី","Map","地图"],
  "list":["បញ្ជី","List","列表"],
  "resetMap":["មើលបណ្ដាញទាំងមូល","View entire network","查看全部网点"],
  "syncError":["មិនអាចផ្ទុកការកែប្រែថ្មីបាន។","Could not load the latest changes.","暂时无法加载最新内容。"],
  "retry":["ព្យាយាមម្ដងទៀត","Try again","重试"],
  "loading":["កំពុងផ្ទុក…","Loading…","加载中…"],
  "openShared":["បើកផ្ទាំងចែករំលែកពេញ","Open community media","打开共享素材页"],
  "dark":["ងងឹត","Dark","深色"],
  "light":["ភ្លឺ","Light","浅色"],
  "theme":["ប្ដូរពន្លឺផ្ទាំង","Switch color theme","切换主题"],
  "language":["ប្ដូរភាសា","Switch language","切换语言"],
  "communityTitle":["ចែករំលែករូបភាព និងវីដេអូ","Create. Upload. Share.","共享素材"],
  "communityIntro":["កន្លែងចែករំលែករបស់ភ្នាក់ងារឡូដា។ មិនចាំបាច់ចូលគណនី។","A shared space for LODA agencies. No account needed.","代理可在这里上传和分享图片、视频，无需登录。"],
  "communityEyebrow":["រូបភាពល្អៗ សម្រាប់ចែករំលែក","GOOD CONTENT, SHARED TOGETHER","代理共享素材"],
  "newUpload":["បង្ហោះមេឌៀថ្មី","New upload","上传素材"],
  "chooseType":["តើអ្នកចង់ចែករំលែកអ្វី?","What would you like to share?","要分享什么？"],
  "chooseIntro":["ជ្រើសប្រភេទមេឌៀ រួចដាក់ឈ្មោះ និងជ្រើសថតរង។","Choose a media type, then add a name and a collection.","请选择素材类型，再填写名称并选择子分类。"],
  "image":["រូបភាព","Image","图片"],
  "video":["វីដេអូ","Video","视频"],
  "imageLimit":["PNG · JPEG · WebP · អតិបរមា 20 MB","PNG · JPEG · WebP · up to 20 MB","PNG、JPEG、WebP，最大 20 MB"],
  "videoLimit":["MP4 · MOV · WebM · ក្រោម 1 GB និងក្រោម 60 វិនាទី","MP4 · MOV · WebM · under 1 GB and under 60 seconds","MP4、MOV、WebM，小于 1 GB，时长少于 60 秒"],
  "mediaName":["ឈ្មោះរូបភាព ឬវីដេអូ","Image or video name","素材名称"],
  "namePlaceholder":["ឧ. សកម្មភាពភ្នាក់ងារខេត្ត","e.g. Our agency activities","例如，外省代理活动"],
  "category":["ប្រភេទ","Category","分类"],
  "subcategory":["ថតរង / ប្រភេទរង","Collection / subcategory","合集 / 子分类"],
  "chooseFile":["ជ្រើសឯកសារ ឬអូសមកដាក់ទីនេះ","Choose a file or drop it here","选择文件或拖到这里"],
  "publicNotice":["មេឌៀដែលបង្ហោះជោគជ័យនឹងអាចមើល និងទាញយកជាសាធារណៈ។","Published uploads can be viewed and downloaded by anyone with the link.","上传成功的素材将公开，任何获得链接的人都可以查看和下载。"],
  "upload":["បង្ហោះ និងចែករំលែក","Upload & share","上传并分享"],
  "resume":["បន្ត Upload","Resume upload","继续上传"],
  "cancel":["បោះបង់","Cancel","取消"],
  "close":["បិទ","Close","关闭"],
  "save":["រក្សាទុក","Save changes","保存修改"],
  "edit":["កែប្រែ","Edit","编辑"],
  "replace":["ប្ដូររូបភាព / ឯកសារ","Replace image / file","替换图片或文件"],
  "remove":["លុប","Delete","删除"],
  "restore":["ស្ដារឡើងវិញ","Restore","恢复"],
  "hidden":["បានលាក់","Hidden","已隐藏"],
  "refresh":["ធ្វើឱ្យថ្មី","Refresh","刷新"],
  "activities":["សកម្មភាពប្រចាំថ្ងៃ","Daily activities","日常活动"],
  "promotions":["ការផ្សព្វផ្សាយ","Promotions","促销活动"],
  "products":["ផលិតផល","Products","产品"],
  "training":["ការណែនាំ / បណ្ដុះបណ្ដាល","Tutorials & training","教程与培训"],
  "other":["ផ្សេងៗ","Other","其它"],
  "Agent Logo":["រូបសញ្ញាភ្នាក់ងារ","Agent logos","代理标志"],
  "newCollection":["ឈ្មោះថតរងថ្មី","New collection name","新建子分类名称"],
  "adminTitle":["គ្រប់គ្រងមេឌៀ និងភ្នាក់ងារ","Manage media & agencies","素材与网点管理"],
  "adminIntro":["អាប់ដេតមេឌៀ និងព័ត៌មានទីតាំងពីផ្ទាំងតែមួយ។","Keep your media and agency details up to date in one place.","管理素材、网点资料和地图位置。"],
  "login":["ចូលគ្រប់គ្រង","Sign in","登录"],
  "loginTitle":["ចូលផ្ទាំង Admin","Admin sign in","管理员登录"],
  "password":["ពាក្យសម្ងាត់","Password","密码"],
  "logout":["ចាកចេញពី Admin","Sign out","退出登录"],
  "mediaTab":["រូបភាព និងវីដេអូ","Images & videos","图片与视频"],
  "branchesTab":["ទិន្នន័យភ្នាក់ងារ","Agencies","网点资料"],
  "analyticsTab":["ស្ថិតិអ្នកចូលមើល","Visits & analytics","访问统计"],
  "allMedia":["មេឌៀទាំងអស់","All media","全部素材"],
  "showHidden":["បង្ហាញមេឌៀដើមដែលបានលាក់","Show hidden original media","显示已隐藏的原始素材"],
  "editMedia":["កែប្រែមេឌៀ","Edit media","编辑素材"],
  "deleteTitle":["លុបមេឌៀនេះ?","Delete this media?","确定删除这份素材吗？"],
  "staticDelete":["មេឌៀដើមនេះនឹងត្រូវលាក់ពីកម្មវិធី ហើយអាចស្ដារវិញបាន។ ឯកសារដើមនៅ GitHub មិនត្រូវបានលុបទេ។","This original item will be hidden from the app and can be restored. Its GitHub file stays intact.","这份原始素材将从网站隐藏，之后可以恢复。GitHub 上的原文件会保留。"],
  "driveDelete":["ឯកសារនេះនឹងត្រូវផ្លាស់ទៅធុងសំរាម Google Drive។","This uploaded file will move to Google Drive Trash.","该文件将移至 Google 云端硬盘回收站。"],
  "newBranch":["បន្ថែមភ្នាក់ងារ","Add agency","添加网点"],
  "editBranch":["កែព័ត៌មានភ្នាក់ងារ","Edit agency details","编辑网点资料"],
  "branchName":["ឈ្មោះភ្នាក់ងារ","Agency name","网点名称"],
  "code":["កូដ","Code","仓库编码"],
  "district":["ស្រុក / ខណ្ឌ","District","区 / 县"],
  "mapLink":["តំណ Google Maps","Google Maps link","Google 地图链接"],
  "profileLink":["តំណរូបភាព","Profile image URL","头像链接"],
  "latitude":["រយៈទទឹង (Latitude)","Latitude","纬度"],
  "longitude":["រយៈបណ្ដោយ (Longitude)","Longitude","经度"],
  "coordinatesHint":["បំពេញទាំងពីរ ដើម្បីបង្ហាញម្ជុលទីតាំងជាក់លាក់។ មិនចាំបាច់បំពេញ បើមានតែតំណផែនទី។","Enter both to show the exact location. Optional if you only have a map link.","填写经纬度即可精确标记位置。只有地图链接时可以留空。"],
  "changePhoto":["រក្សាទុក ហើយប្ដូររូបភាព","Save & change photo","保存并更换头像"],
  "hideBranch":["លាក់ទីតាំង","Hide agency","隐藏网点"],
  "showBranch":["បង្ហាញទីតាំងវិញ","Restore agency","恢复显示"],
  "showHiddenBranches":["បង្ហាញទីតាំងដែលបានលាក់","Show hidden agencies","显示已隐藏的网点"],
  "branchSaved":["បានរក្សាទុកព័ត៌មានភ្នាក់ងារ","Agency details saved","已保存网点资料"],
  "analyticsTitle":["ចំនួនអ្នកចូលមើល","Website traffic","网站访问统计"],
  "analyticsIntro":["ស្ថិតិសរុបក្នុងរយៈពេល 30 ថ្ងៃចុងក្រោយ។ Visits ជាចំនួនវគ្គចូលមើលប៉ាន់ស្មាន មិនមែនចំនួនមនុស្សពិតប្រាកដទេ។","Aggregate activity over the last 30 days. Visits estimate browsing sessions, not individual people.","近 30 天的汇总数据。访问次数按会话估算，同一人可能多次访问。"],
  "analyticsDisabled":["មិនទាន់បើកការរាប់ស្ថិតិលើគេហទំព័រពិតទេ។ កំណត់ ANALYTICS_ENABLED ក្នុង Script Properties ដើម្បីចាប់ផ្ដើម។","Live counting is not enabled. Set ANALYTICS_ENABLED in Script Properties to start.","线上访问统计尚未启用。可在脚本属性中设置 ANALYTICS_ENABLED。"],
  "views":["ការបើកទំព័រ","Page views","页面浏览量"],
  "visits":["វគ្គចូលមើល","Estimated visits","估算访问次数"],
  "today":["ថ្ងៃនេះ","Today","今天"],
  "last30":["30 ថ្ងៃចុងក្រោយ","Last 30 days","近 30 天"],
  "date":["កាលបរិច្ឆេទ","Date","日期"],
  "noStats":["មិនទាន់មានទិន្នន័យស្ថិតិ","No analytics data yet","暂无访问数据"],
  "uploadDone":["បានបង្ហោះ និងចែករំលែកមេឌៀ","Your media is published","素材已发布"],
  "saved":["បានរក្សាទុកការកែប្រែ","Changes saved","修改已保存"],
  "deleted":["បានលុបមេឌៀចេញពីកម្មវិធី","Media removed from the app","素材已移除"],
  "restored":["បានស្ដារមេឌៀ","Media restored","素材已恢复"],
  "checking":["កំពុងពិនិត្យឯកសារ…","Checking your file…","正在检查文件…"],
  "uploading":["កំពុងបង្ហោះ","Uploading","正在上传"],
  "processing":["បានផ្ទេរឯកសារ។ កំពុងរង់ចាំ Google Drive ពិនិត្យរយៈពេលវីដេអូ…","File transferred. Waiting for Google Drive to verify video duration…","文件已传输，正在等待 Google 云端硬盘验证视频时长…"],
  "processingLater":["Google Drive កំពុងពិនិត្យវីដេអូ។ ចុច «បន្ត Upload» ដើម្បីពិនិត្យម្ដងទៀត។","Google Drive is still processing this video. Use Resume upload to check again.","Google 云端硬盘仍在处理视频。请稍后点击「继续上传」重试。"],
  "uploadFirst":["សូមបញ្ចប់ ឬបោះបង់ Upload បច្ចុប្បន្នជាមុន","Finish or cancel your current upload first","请先完成或取消当前上传"],
  "cancelled":["បានបោះបង់ Upload","Upload cancelled","已取消上传"],
  "cancelling":["កំពុងបោះបង់…","Cancelling…","正在取消…"],
  "signedOut":["បានចាកចេញពី Admin","Signed out","已退出登录"],
  "unsupported":["ប្រភេទឯកសារមិនត្រឹមត្រូវ","Unsupported file type","不支持此文件类型"],
  "videoTooBig":["វីដេអូត្រូវតិចជាង 1 GB","Video must be under 1 GB","视频必须小于 1 GB"],
  "videoTooLong":["វីដេអូត្រូវក្រោម 60 វិនាទី","Video must be under 60 seconds","视频时长必须少于 60 秒"],
  "imageTooBig":["រូបភាពអតិបរមា 20 MB","Image must be 20 MB or smaller","图片不能超过 20 MB"],
  "selectImage":["សូមជ្រើសរូបភាព","Please choose an image","请选择图片"],
  "selectVideo":["សូមជ្រើសវីដេអូ","Please choose a video","请选择视频"],
  "fileReadError":["មិនអាចអានឯកសារ","Could not read the file","无法读取文件"],
  "previewLabel":["Preview ក្នុងកុំព្យូទ័រ · ការកែប្រែរក្សាទុកតែនៅក្នុងកុំព្យូទ័រនេះ មិនប៉ះពាល់គេហទំព័រពិត។","Local preview · Changes stay on this computer and do not affect the live site.","本地预览 · 修改仅保存在本机，不会影响线上网站或 Google 云端硬盘。"],
  "Caption":["Caption","Caption","文案"],
  "navigation":["ម៉ឺនុយ","Navigation","网站导航"],
  "backTop":["ត្រឡប់ទៅខាងលើ","Back to top","返回顶部"],
  "freight":["ប៉ាន់ស្មានថ្លៃដឹក","Freight estimate","运费估算"],
  "branchSearch":["ស្វែងរកសាខា","Branch finder","网点查询"],
  "searchProfile":["ស្វែងរកកូដឃ្លាំង ឈ្មោះឃ្លាំង ឬភ្នាក់ងារ…","Search warehouse code, name or salesperson…","搜索仓库编码、仓库名称或业务员…"],
  "sortProfiles":["តម្រៀបរូបភាព","Sort profiles","头像排序"],
  "sortDefault":["លំដាប់ដើម","Default order","默认顺序"],
  "sortAsc":["កូដឃ្លាំង ពីតូចទៅធំ ↑","Warehouse code ↑","仓库编码 ↑"],
  "sortDesc":["កូដឃ្លាំង ពីធំទៅតូច ↓","Warehouse code ↓","仓库编码 ↓"],
  "posterTypes":["ប្រភេទផ្ទាំងផ្សព្វផ្សាយក្នុងស្រុក","Local poster types","本土海报分类"]
 };
 const languages={km:'ខ្មែរ',en:'English',zh:'中文'};
 const index={km:0,en:1,zh:2};
 const isLanguage=value=>Object.hasOwn(languages,value);
 const isTheme=value=>value==='light'||value==='dark';
 const safeRead=key=>{try{return localStorage.getItem(key);}catch(_){return null;}};
 const query=new URLSearchParams(location.search),initial=document.body?.dataset||{};
 let lang=[query.get('lang'),initial.initialLang,safeRead('loda:lang')].find(isLanguage)||'km';
 let theme=[query.get('theme'),initial.initialTheme,safeRead('loda:theme')].find(isTheme)||'light';
 function t(key){return Object.hasOwn(strings,key)?strings[key][index[lang]]:key;}
 function translateText(text){
  const entry=Object.values(strings).find(labels=>labels.includes(text));
  return entry?entry[index[lang]]:text;
 }
 function preferenceControls(node){
  let language=node.querySelector('select.language-switch');
  if(!language){
   language=document.createElement('select');
   language.className='language-switch';
   for(const [code,name] of Object.entries(languages)){
    const option=document.createElement('option');
    option.value=code;option.lang=code;option.textContent=name;
    language.append(option);
   }
   language.onchange=()=>set({lang:language.value});
   const mode=document.createElement('button');
   mode.type='button';mode.className='theme-switch';mode.setAttribute('role','switch');
   const icon=document.createElement('span');
   icon.className='theme-icon';icon.setAttribute('aria-hidden','true');
   const label=document.createElement('span');
   label.className='theme-label';
   mode.append(icon,label);
   mode.onclick=()=>set({theme:theme==='light'?'dark':'light'});
   node.replaceChildren(language,mode);
  }
  language.value=lang;
  language.title=t('language');
  language.setAttribute('aria-label',language.title);
  const mode=node.querySelector('.theme-switch');
  mode.setAttribute('aria-checked',String(theme==='dark'));
  mode.title=t('theme');
  mode.setAttribute('aria-label',mode.title);
  mode.querySelector('.theme-icon').textContent=theme==='dark'?'☾':'☀';
  mode.querySelector('.theme-label').textContent=t(theme);
 }
 function apply(){
  document.documentElement.lang=lang;
  document.documentElement.dataset.theme=theme;
  document.documentElement.style.colorScheme=theme;
  document.querySelectorAll('[data-i18n]').forEach(node=>node.textContent=t(node.dataset.i18n));
  document.querySelectorAll('[data-i18n-placeholder]').forEach(node=>node.placeholder=t(node.dataset.i18nPlaceholder));
  document.querySelectorAll('[data-i18n-label]').forEach(node=>node.setAttribute('aria-label',t(node.dataset.i18nLabel)));
  document.querySelectorAll('[data-preferences]').forEach(preferenceControls);
 }
 function changed(){
  // Keep explicit language/theme links current without changing other filters.
  if((query.has('lang')||query.has('theme'))&&window.history?.replaceState){
   const url=new URL(location.href);
   if(query.has('lang'))url.searchParams.set('lang',lang);
   if(query.has('theme'))url.searchParams.set('theme',theme);
   window.history.replaceState(window.history.state,'',url);
  }
  apply();
  window.dispatchEvent(new CustomEvent('loda:preferences',{detail:{lang,theme}}));
 }
 function set(values){
  if(isLanguage(values.lang))lang=values.lang;
  if(isTheme(values.theme))theme=values.theme;
  try{localStorage.setItem('loda:lang',lang);localStorage.setItem('loda:theme',theme);}catch(_){}
  changed();
 }
 window.LodaUI={t,get lang(){return lang;},get theme(){return theme;},set,apply,translateText};
 window.addEventListener('message',event=>{
  const data=event.data,expected=document.body?.dataset.parentOrigin;
  if(!expected||event.origin!==expected||(event.source!==window.top&&event.source!==window.parent)||data?.type!=='loda:preferences')return;
  if(!isLanguage(data.lang)||!isTheme(data.theme))return;
  if(data.lang!==lang||data.theme!==theme)set({lang:data.lang,theme:data.theme});
 });
 function loadSaved(){
  const nextLang=safeRead('loda:lang'),nextTheme=safeRead('loda:theme');
  const previousLang=lang,previousTheme=theme;
  if(isLanguage(nextLang))lang=nextLang;
  if(isTheme(nextTheme))theme=nextTheme;
  if(previousLang!==lang||previousTheme!==theme)changed();
 }
 window.addEventListener('storage',event=>{if(event.key==='loda:lang'||event.key==='loda:theme')loadSaved();});
 window.addEventListener('pageshow',event=>{if(event.persisted)loadSaved();});
 // A standalone shared link can carry the chosen language back from the gallery.
 if(!initial.parentOrigin&&(isLanguage(query.get('lang'))||isTheme(query.get('theme')))){
  try{
   if(isLanguage(query.get('lang')))localStorage.setItem('loda:lang',lang);
   if(isTheme(query.get('theme')))localStorage.setItem('loda:theme',theme);
  }catch(_){}
 }
 apply();
})();
