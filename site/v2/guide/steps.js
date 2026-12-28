'use strict';
// Each translation is Khmer, Chinese, English. The first two numbers in each
// instruction locate its numbered pin, relative to a 390 × 844 screen.
const GuideSteps=[
  {
    id:'language',
    title:["ប្ដូរភាសា","切换界面语言","Change the interface language"],
    frames:[
      {shot:'01',notes:[
        [151,32,["ចុចទង់ជាតិនៅជ្រុងខាងស្ដាំលើ។","点右上角的国旗。","Tap the flag at the top right."]],
        [352,201,["ជ្រើស ខ្មែរ 中文 ឬ English។ ក្នុងរូបនេះ ចុច «中文» ដើម្បីប្ដូរទៅភាសាចិន។","选「ខ្មែរ」「中文」或「English」。图中以切换到中文为例。","Choose ខ្មែរ, 中文 or English. Here, tap 中文 for Chinese."]]
      ]}
    ],
    tip:["ភាសាម៉ឺនុយ និងភាសាលើផ្ទាំងផ្សាយអាចខុសគ្នា។ មើលជំហានទី ៥។","界面和海报可以用不同语言。选海报语言请看第 5 步。","The interface and artwork can use different languages. See step 5 for artwork."]
  },
  {
    id:'latest',
    title:["មើលមេឌៀថ្មីៗ","查看最新素材","See what’s new"],
    frames:[
      {shot:'02',notes:[
        [99,711,["ចុច «ថ្មីៗ» នៅខាងក្រោម ដើម្បីមើលមេឌៀដែលទើបបន្ថែម។","点底部「最新」，按日期浏览新素材。","Tap Latest at the bottom to browse new items by date."]],
        [259,380,["ចុចប៊ូតុងពណ៌បៃតង ដើម្បីមើលមេឌៀដែលអ្នកមិនទាន់ទាញយក។","点绿色按钮查看尚未下载的素材。","Tap the green button to see items you still need to download."]]
      ]}
    ],
    tip:["បើបានស្នើទាញយកអស់ហើយ ប៊ូតុងនេះនឹងបង្ហាញប្រវត្តិទាញយក។","都已发起下载时，这个按钮会改为查看本次下载记录。","Once you’ve requested everything, the button opens this batch’s download history."]
  },
  {
    id:'search',
    title:["ស្វែងរក និងចម្រាញ់","搜索与筛选","Search and filter"],
    frames:[
      {shot:'03',notes:[
        [132,168,["ក្នុង «មេឌៀ» ជ្រើស «ផ្ទាំងផ្សាយ» រួចវាយលេខកូដ ឈ្មោះ ឬពាក្យគន្លឹះ។","在素材库打开「海报」，输入编号、名称或关键词。","Open Posters in the library. Enter a code, name or keyword."]],
        [158,612,["ចុច «ចម្រាញ់» ដើម្បីជ្រើសលក្ខខណ្ឌ រួចមើលលទ្ធផល។","点「筛选」，选好条件后查看结果。","Tap Filter, choose the conditions and show the results."]]
      ]}
    ],
    tip:["បើរកមិនឃើញ សូមលុបពាក្យស្វែងរក ហើយពិនិត្យភាសា និងប្រភេទដែលបានជ្រើស។","找不到时先清空搜索框，再检查海报语言和业务分类。","No results? Clear the search box, then check the artwork language and category."]
  },
  {
    id:'poster',
    title:["មើលផ្ទាំងផ្សាយឱ្យច្បាស់","查看海报详情","Inspect a poster"],
    frames:[
      {shot:'04',notes:[
        [260,462,["ចុចលើផ្ទាំងផ្សាយ ដើម្បីមើលរូបធំ ចំណងជើង និងលេខកូដ។","点海报缩略图，查看大图、标题和编号。","Tap a poster to open its image, title and code."]]
      ]},
      {shot:'04b',notes:[
        [213,371,["ចុចកែវពង្រីក មើលតម្លៃ និងអក្សរតូចៗ។ ចុចម្ដងទៀតដើម្បីបង្រួម។","点放大镜看清价格和小字，再点一次缩回。","Tap the magnifier to read prices and fine print. Tap again to zoom out."]]
      ]}
    ],
    tip:["ពេលរូបនៅទំហំធម្មតា អូសទៅឆ្វេង ឬស្ដាំ ដើម្បីមើលរូបផ្សេង។","缩回后可左右滑动，继续查看相邻图片。","When zoomed out, swipe left or right to browse adjacent images."]
  },
  {
    id:'editions',
    title:["ប្ដូរភាសាផ្ទាំងផ្សាយ","切换同款语言版本","Switch artwork language"],
    frames:[
      {shot:'05',notes:[
        [63,194,["ចុចទង់កម្ពុជា ដើម្បីមើលផ្ទាំងផ្សាយជាភាសាខ្មែរ។","点柬埔寨国旗，查看柬文海报。","Tap the Cambodian flag for Khmer posters."]],
        [267,194,["ចុចទង់ចិន ដើម្បីរកផ្ទាំងផ្សាយជាភាសាចិន។ បើមានរូបដូចគ្នាពីរភាសា អ្នកអាចប្ដូរនៅក្នុងព័ត៌មានលម្អិត។","点中国国旗找中文海报。已配对的同款也可在详情里直接切换语言。","Tap the Chinese flag for Chinese posters. For a verified pair, switch versions in the item details."]]
      ]}
    ],
    tip:["រូបនេះបង្ហាញការចម្រាញ់តាមភាសា។ បើគ្មានគូដែលបានផ្ទៀងផ្ទាត់ទេ ប៊ូតុងប្ដូរក្នុងរូបនឹងមិនបង្ហាញទេ។","图中是语言筛选。只有核实过的同款才会在详情里显示切换按钮。","This screenshot shows the language filter. Only verified pairs have a switch in the detail view."]
  },
  {
    id:'single',
    title:["ទាញយកមួយឯកសារ","下载单个素材","Download one file"],
    frames:[
      {shot:'06',notes:[
        [261,705,["បើករូប ឬវីដេអូ រួចចុច «ទាញយក» នៅខាងក្រោម។ បើមានសារសួរ សូមជ្រើសកន្លែងរក្សាទុក។","打开海报或视频，点底部「下载」。如果手机询问保存位置，选好后确认。","Open a poster or video and tap Download at the bottom. Choose where to save it if prompted."]]
      ]}
    ],
    tip:["ពិនិត្យក្នុងថតទាញយក ឬអាល់ប៊ុមរូបថត មុនសម្គាល់ថាបានរក្សាទុក។","在手机的下载文件夹或相册找到文件后，再确认已保存。","Check Downloads or Photos on your device before confirming that the file was saved."]
  },
  {
    id:'set',
    title:["ទាញយកកម្រងរូប Facebook","下载 Facebook 组图","Download a Facebook set"],
    frames:[
      {shot:'07',notes:[
        [104,190,["បើកកម្រងរូប Facebook។ ចុចរូបតូចៗ ដើម្បីពិនិត្យលំដាប់រូប។","打开一套 Facebook 组图，点缩略图核对发帖顺序。","Open a Facebook set. Tap the thumbnails to check the posting order."]],
        [332,705,["ចុច «ទាញយកទាំងក្រុម»។","点「下载整组」。","Tap Get full set."]]
      ]},
      {shot:'07b',notes:[
        [284,699,["ចុច «ទាញយក 4 សន្លឹក» ដើម្បីរក្សាទុកតាមលំដាប់។ បើកម្មវិធីរុករករារាំង សូមចុចរូបនីមួយៗតាមលេខ។","图例为 4 张，点「逐张下载 4 张」。若浏览器拦截连续下载，按顺序逐张点。","For this set, tap Get 4 images. If the browser blocks multiple downloads, tap each row in order."]]
      ]}
    ],
    tip:["រូបនីមួយៗជាឯកសារដាច់ដោយឡែក។ ពេលបង្ហោះ សូមជ្រើសរូបតាមលំដាប់លេខ។","组图按单张保存，发帖时按编号顺序选图。","Each image is saved separately. Select them in number order when posting."]
  },
  {
    id:'missing',
    title:["ទាញយករូបដែលខ្វះ","补下载遗漏图片","Get missing images"],
    frames:[
      {shot:'08',notes:[
        [356,185,["រូបបីដំបូងមានសញ្ញាធីក។ លេខ 3/4 បង្ហាញថានៅខ្វះរូបទី 4។","前三张已有勾号，进度为 3/4，还缺第 4 张。","Three thumbnails are checked. The 3/4 count tells you image 4 is still missing."]],
        [268,700,["ចុច «ទាញយក 1 ដែលខ្វះ» ដើម្បីទាញយកតែរូបចុងក្រោយ។","点「补下载 1 张」，这次只下载缺的那一张。","Tap Get 1 missing to request only the last image."]]
      ]}
    ],
    tip:["បើរូបមានសញ្ញាធីក តែរកមិនឃើញក្នុងទូរសព្ទ សូមជ្រើសរូបនោះ ហើយទាញយកម្ដងទៀត។","有勾号但手机上找不到图片时，选中那张图，再点「重下当前」。","If a checked image is missing on your phone, select that thumbnail and download it again."]
  },
  {
    id:'batch',
    title:["ទាញយកច្រើនដោយមិនស្ទួន","批量下载与自动去重","Skip repeats in a batch"],
    frames:[
      {shot:'09',notes:[
        [240,439,["ក្នុងបញ្ជីមេឌៀ ចុច «ទាញយកច្រើន»។","在素材列表点「批量下载」。","Tap Select above the list of items."]]
      ]},
      {shot:'09b',notes:[
        [119,386,["ធីករូបដែលចង់បាន។","勾选要下载的素材。","Check the items you want."]],
        [197,655,["ពិនិត្យចំនួន រួចចុច «ទាញយក» ខាងក្រោម។","核对已选数量，点底部「下载所选」。","Check the selection count, then tap Download at the bottom."]]
      ]},
      {shot:'09c',notes:[
        [270,261,["ទុក «រំលងឯកសារដែលបានស្នើរួច» ឱ្យបើក ដើម្បីចៀសវាងទាញយកស្ទួន។","保持勾选「跳过已有记录的文件」。","Leave Skip previously requested files on."]],
        [264,690,["ចុចទាញយក។ បើឃើញជម្រើសរក្សាទុក សូមជ្រើសអាល់ប៊ុមរូបថតក្នុងម៉ឺនុយទូរសព្ទ។","核对数量，点下载。如出现「保存到相册」，点保存后在系统菜单里选「存储图像」或相册。","Tap Download. If Save to Photos appears, tap Save and choose Save Images or your gallery."]]
      ]}
    ],
    tip:["កម្មវិធីពិនិត្យប្រវត្តិសំណើទាញយក។ វាមិនអាចពិនិត្យឯកសារក្នុងទូរសព្ទបានទេ។","去重依据下载记录，包含仅发起过的请求。网站无法检查手机里是否仍有文件。","Skipping uses request history, including unconfirmed downloads. It cannot check files on your device."]
  },
  {
    id:'favorite',
    title:["រក្សាទុកក្នុងចំណូលចិត្ត","收藏素材","Save a favorite"],
    frames:[
      {shot:'10',notes:[
        [115,346,["ចុចបេះដូងនៅជ្រុងខាងស្ដាំលើរូប។ បេះដូងក្រហមបង្ហាញថាបានរក្សាទុក។","点图片右上角的爱心。爱心变红就收藏好了。","Tap the heart at the top right of the image. A red heart means it’s saved."]],
        [108,698,["ចុច «ចំណូលចិត្ត» នៅខាងក្រោម ដើម្បីរករូបនោះវិញ។","点底部「收藏」，随时找回这份素材。","Tap Favorites at the bottom to find the item again."]]
      ]}
    ],
    tip:["ចុចបេះដូងម្ដងទៀត ដើម្បីដកចេញពីចំណូលចិត្ត។","再点一次爱心即可取消收藏。","Tap the heart again to remove the item from Favorites."]
  },
  {
    id:'history',
    title:["ពិនិត្យប្រវត្តិទាញយក","查看下载历史","Check download history"],
    frames:[
      {shot:'11',notes:[
        [327,699,["ចុច «ទាញយក» នៅខាងក្រោម ដើម្បីមើលប្រវត្តិទាញយក។","点底部「下载」，查看下载记录。","Tap Downloads at the bottom to see your history."]],
        [260,444,["បើករូប ឬកម្រងរូប ដើម្បីពិនិត្យពេលវេលា និងមើលថាតើនៅខ្វះរូបណាខ្លះ។","打开素材，核对下载时间和组图里还缺的图片。","Open an item to check the request time and see which images are missing."]]
      ]}
    ],
    tip:["បើបានស្នើរួច តែឯកសារមិនបានរក្សាទុក អ្នកអាចលុបកំណត់ត្រានោះ ហើយទាញយកម្ដងទៀត។","发起下载后若没找到文件，可以撤销该条记录再下载。","If a request didn’t save the file, undo that record and download it again."]
  },
  {
    id:'caption',
    title:["ចម្លងអត្ថបទ","复制文案","Copy a caption"],
    frames:[
      {shot:'12',notes:[
        [326,705,["ក្នុង «មេឌៀ» ជ្រើស «អត្ថបទ»។ បើកអត្ថបទដែលចង់ប្រើ រួចចុច «ចម្លងអត្ថបទ»។","在「素材库 → 文案」打开要用的内容，点「复制文案」。","Go to Library → Captions. Open a caption and tap Copy caption."]]
      ]}
    ],
    tip:["បិទភ្ជាប់ក្នុង Facebook រួចពិនិត្យតម្លៃ កាលបរិច្ឆេទ និងលេខទូរសព្ទមុនបង្ហោះ។","粘贴到 Facebook 发帖框后，先核对价格、日期和联系方式。","Paste it into Facebook. Check the prices, dates and contact details before posting."]
  },
  {
    id:'posted',
    title:["សម្គាល់ថាបានបង្ហោះ","标记已发布","Mark an item as posted"],
    frames:[
      {shot:'13',notes:[
        [258,585,["ក្រោយបង្ហោះរួច ត្រឡប់មកមើលព័ត៌មានលម្អិត រួចចុច «សម្គាល់ថាបានបង្ហោះ»។","在 Facebook 发帖后，回到素材详情点「标记已发布」。","After posting on Facebook, return to the item and tap Mark as posted."]]
      ]}
    ],
    tip:["នេះជាកំណត់ត្រាផ្ទាល់ខ្លួន។ កម្មវិធីមិនបង្ហោះជំនួសអ្នកទេ។ មើលបញ្ជីក្នុង «ខ្ញុំ» → «បានបង្ហោះ»។","这个标记只做个人记录，网站不会代发。点「我的 → 已发布」可以查看。","This only updates your own records. The app won’t post for you. Find the list under Me → Posted."]
  },
  {
    id:'guest',
    title:["ប្រើជាភ្ញៀវ","使用游客模式","Browse as a guest"],
    frames:[
      {shot:'14',notes:[
        [274,708,["ចុច «ខ្ញុំ» នៅជ្រុងខាងស្ដាំក្រោម ដើម្បីមើលថាអ្នកកំពុងប្រើជាភ្ញៀវឬអត់។","点右下角「我的」，查看当前是否为游客。","Tap Me at the bottom right to check whether you’re browsing as a guest."]]
      ]},
      {shot:'14b',notes:[
        [257,700,["ចុច «បន្តជាភ្ញៀវ»។ អ្នកអាចទាញយក និងរក្សាទុកក្នុងចំណូលចិត្តដោយមិនបាច់ចូលគណនី។","点「继续以游客身份使用」。无需登录也能下载、收藏。","Tap Continue as guest. You can download and save favorites without signing in."]]
      ]}
    ],
    tip:["ប្រវត្តិភ្ញៀវនៅតែក្នុងកម្មវិធីរុករកនេះ។ បើលុបទិន្នន័យគេហទំព័រ ប្រវត្តិនេះអាចបាត់។","游客记录只存在当前浏览器。清除网站数据可能会丢失这些记录。","Guest activity stays in this browser. Clearing site data can remove it."]
  },
  {
    id:'login',
    title:["ចូលដោយប្រើ Google","使用 Google 登录","Sign in with Google"],
    frames:[
      {shot:'15',notes:[
        [100,352,["បើចង់ប្រើប្រវត្តិលើឧបករណ៍ផ្សេង បើក «ខ្ញុំ» រួចចុច «ចូលដោយប្រើ Google»។","要跨设备同步，打开「我的」，点「使用 Google 登录」。","To sync across devices, open Me and tap Sign in with Google."]]
      ]},
      {shot:'15b',notes:[
        [253,622,["ចុច «ភ្ជាប់គណនីជាមួយ Google» រួចជ្រើសគណនីរបស់អ្នកក្នុងផ្ទាំង Google។","点「继续使用 Google」，在 Google 弹窗里选择自己的账号。","Tap Continue with Google and choose your account in the Google window."]]
      ]}
    ],
    tip:["ប្រើគណនីដដែលលើគ្រប់ឧបករណ៍។ កម្មវិធីធ្វើសមកាលកម្មប្រវត្តិ។ ឯកសារដែលទាញយករួចនៅលើឧបករណ៍ដើម។","另一台设备也要登录同一账号。同步的是个人记录，下载的文件仍在原设备上。","Use the same account on your other device. Activity syncs, while downloaded files stay on the original device."]
  },
  {
    id:'merge',
    title:["បញ្ចូលប្រវត្តិភ្ញៀវ","合并本机记录","Merge guest activity"],
    frames:[
      {shot:'16',notes:[
        [324,706,["ពិនិត្យឈ្មោះគណនី និងចំនួនកំណត់ត្រា។ បើជាប្រវត្តិរបស់អ្នក ចុច «បញ្ចូលប្រវត្តិលើឧបករណ៍នេះ»។","检查账号和记录数量。确认是自己的记录后，点「合并本机记录」。","Check the account and the counts. If these records are yours, tap Merge local activity."]],
        [68,706,["បើប្រើទូរសព្ទរួមគ្នា ឬមិនទាន់ប្រាកដ ចុច «មិនទាន់បញ្ចូល»។ អ្នកអាចបញ្ចូលពេលក្រោយក្នុង «ខ្ញុំ»។","若是共用设备或不确定，选「暂不合并」。以后可从「我的」手动合并。","On a shared device or if unsure, choose Not now. You can merge later from Me."]]
      ]}
    ],
    tip:["រូបនេះប្រើគណនីឧទាហរណ៍។ ប្រវត្តិភ្ញៀវមិនបញ្ចូលដោយស្វ័យប្រវត្តិទេ ហើយនៅលើឧបករណ៍ដដែលក្រោយបញ្ចូល។","图中为示例账号。游客记录不会自动合并，合并后本机仍保留原记录。","Sample account shown. Merging is optional and keeps the original guest records on this device."]
  },
  {
    id:'logout',
    title:["ចាកចេញពីគណនី","退出登录","Sign out"],
    frames:[
      {shot:'17',notes:[
        [254,175,["បើក «ខ្ញុំ» រួចពិនិត្យស្ថានភាពក្រោមឈ្មោះ។ រង់ចាំរហូតដល់ឃើញ «បានធ្វើសមកាលកម្ម»។","打开「我的」，查看昵称下方的状态，等到显示「已同步」。","Open Me. Wait for Up to date to appear below your name."]],
        [155,711,["ចុច «ចាកចេញពីគណនី»។ កម្មវិធីនឹងបង្ហាញប្រវត្តិភ្ញៀវលើឧបករណ៍នេះវិញ។","点「退出登录」，页面会恢复本机游客记录。","Tap Sign out to return to this device’s guest activity."]]
      ]}
    ],
    tip:["រូបនេះប្រើគណនីឧទាហរណ៍។ បើមានការកែប្រែមិនទាន់បានធ្វើសមកាលកម្ម សូមចូលគណនីដដែលលើឧបករណ៍នេះវិញ។","图中为示例账号。若退出时仍有未同步的改动，请在这台设备重新登录同一账号。","Sample account shown. If changes were pending at sign-out, sign back in here with the same account."]
  }
];
