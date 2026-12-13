const el = id => document.getElementById(id);
const put = (id,html) => el(id).innerHTML = html;
const languages = ['zh','en','km'];
const t = (...labels) => labels[+el('lang').value];
const fields = ['origin','destination','mode','goods','weight','length','width','height'];
const values = () => Object.fromEntries(fields.map((id,i)=>[id,i<4?el(id).value:el(id).valueAsNumber]));

function render(){
  const old = el('origin') && fields.map(id=>el(id).value);
  document.documentElement.lang = languages[el('lang').value];
  const title = t('运费估算','Freight estimate','ប៉ាន់ស្មានថ្លៃដឹកជញ្ជូន');
  document.title = 'LODA · '+title;
  put('title',title);
  put('brand',t('外省代理','Province agencies','ភ្នាក់ងារខេត្ត'));
  put('nav','<a href="../">'+t('素材库','Library','បណ្ណាល័យ')+'</a><a href="../map/">'+t('网点查询','Find a branch','ស្វែងរកសាខា')+'</a><a href="../?view=shared">'+t('共享素材','Community','ចែករំលែក')+'</a><span class="active">'+title+'</span>');
  put('notice',t('价格生效日','Rates effective','តម្លៃចាប់ពី')+' · '+freightPrices.date);
  put('label',t('预计基础运费','Estimated base freight','ថ្លៃដឹកប៉ាន់ស្មាន')+' · USD');
  put('theme',LodaUI.theme==='dark'?'☾':'☀');
  el('theme').title=t('切换主题','Switch theme','ប្ដូរពណ៌');
  function group(n,title,rows){
    return '<h2><span class="num">'+n+'</span>'+title+'</h2><div class="grid">'+rows.map(([id,label,options])=>{
      const control = typeof options==='string'
        ? '<span class="box"><input required type="number" inputmode="decimal" min="0" step="any" id="'+id+'" placeholder="0"><span>'+options+'</span></span>'
        : '<select class="box" id="'+id+'">'+Object.entries(options).map(([value,text])=>'<option value="'+value+'">'+text+'</option>').join('')+'</select>';
      return '<label>'+label+control+'</label>';
    }).join('')+'</div>';
  }
  put('form',group(1,t('运输信息','Shipping details','ព័ត៌មានដឹកជញ្ជូន'),[
    ['origin',t('启运地','Origin','កន្លែងចេញដំណើរ'),{foshan:t('佛山','Foshan','ហ្វូសាន'),yiwu:t('义乌','Yiwu','អ៊ីវូ')}],
    ['destination',t('目的地','Destination','គោលដៅ'),{pp:t('金边','Phnom Penh','ភ្នំពេញ'),province:t('外省','Provinces','តាមខេត្ត')}],
    ['mode',t('运输方式','Transport','មធ្យោបាយដឹកជញ្ជូន'),{road:t('陆运','Road','ផ្លូវគោក'),sea:t('海运','Sea','ផ្លូវសមុទ្រ')}],
    ['goods',t('货物类型','Goods','ប្រភេទទំនិញ'),{
      general:t('普货 · 自动判定','General · Auto','ទំនិញធម្មតា'),
      promo:t('海运特价普货','Sea special','តម្លៃពិសេសផ្លូវសមុទ្រ'),
      shopping:t('LODA APP 代购','LODA APP purchase','ទិញតាម LODA APP'),
      special:t('特殊货','Special goods','ទំនិញពិសេស')
    }]
  ])+'<p class="small" id="hint"></p><div class="sep"></div>'+group(2,t('重量与尺寸','Weight and dimensions','ទម្ងន់ និងទំហំ'),[
    ['weight',t('实重','Actual weight','ទម្ងន់ពិត'),'kg'],
    ['length',t('长','Length','បណ្តោយ'),'cm'],
    ['width',t('宽','Width','ទទឹង'),'cm'],
    ['height',t('高','Height','កម្ពស់'),'cm']
  ])+'<div class="actions"><button>'+t('计算运费','Calculate','គណនាថ្លៃដឹក')+'</button><button type="reset" class="outline">'+t('重置','Reset','កំណត់ឡើងវិញ')+'</button></div>');
  if(old) fields.forEach((id,i)=>el(id).value=old[i]);
  put('notes','<h2>'+t('费用说明','Notes','ចំណាំ')+'</h2><ul>'+[t('金边市区派送另加 $'+freightPrices.cityDelivery+'/m³。','Phnom Penh city delivery adds $'+freightPrices.cityDelivery+'/m³.','ការដឹកក្នុងក្រុងភ្នំពេញ បន្ថែម $'+freightPrices.cityDelivery+'/m³។'),t('重货使用叉车或吊车装卸另收费。','Forklift or crane handling for heavy cargo costs extra.','ការលើកដាក់ទំនិញធ្ងន់ដោយរថយន្តលើក ឬស្ទូច គិតថ្លៃបន្ថែម។'),t('特殊货须经团队确认后才能接收。','Special goods require prior team approval.','ទំនិញពិសេសត្រូវទទួលការបញ្ជាក់ពីក្រុមការងារជាមុន។'),t('未列价格请咨询 LODA。','Contact LODA for unlisted rates.','បើគ្មានតម្លៃក្នុងតារាង សូមទាក់ទង LODA។'),t('最终价格和是否可承运，以 LODA 确认为准。','LODA confirms the final price and acceptance.','តម្លៃចុងក្រោយ និងការទទួលដឹក អាស្រ័យលើការបញ្ជាក់ពី LODA។')].map(s=>'<li>'+s+'</li>').join('')+'</ul>');
  update();
}
function update(){
  const x=values(), result=estimate(x,freightPrices);
  const messages={
    special:t('电子、电器、酒类、电池、危险品、化工、机械、品牌等，请先咨询 LODA 团队确认。','Electronics, appliances, alcohol, batteries, hazardous goods, chemicals, machinery and branded goods require prior LODA confirmation.','គ្រឿងអេឡិចត្រូនិក អគ្គិសនី ស្រា ថ្ម ទំនិញគ្រោះថ្នាក់ សារធាតុគីមី ម៉ាស៊ីន និងម៉ាកល្បី សូមសួរក្រុម LODA ជាមុន។'),
    shopping:t('仅限佛山 LODA APP 代购','Foshan only · LODA APP purchasing service','សម្រាប់តែសេវាទិញជំនួស LODA APP ពីហ្វូសាន')+' · '+freightPrices.shoppingDate,
    promo:t('佛山海运特价须同时满足','Foshan sea special requires both','តម្លៃពិសេសផ្លូវសមុទ្រពីហ្វូសានត្រូវការ')+' > 1 m³ · &lt; 300 kg/m³',
    input:t('请填写大于零的实重和长、宽、高。','Enter a positive weight and all three dimensions.','សូមបញ្ចូលទម្ងន់ និងទំហំទាំងបីធំជាងសូន្យ។'),
    consult:t('请咨询 LODA','Contact LODA','សូមទាក់ទង LODA')
  };
  put('hint',messages[x.goods]||t('实重达到 50 kg 或体积达到 0.3 m³ 按物流计费。快递最低计费 100 g。','Freight starts at 50 kg or 0.3 m³. Express minimum is 100 g.','គិតតាមមាឌចាប់ពី 50 kg ឬ 0.3 m³។ បញ្ញើអប្បបរមា 100 g។'));
  const selected=id=>el(id).selectedOptions[0].text;
  put('route',selected('origin')+' → '+selected('destination')+' · '+selected('mode'));
  const heading='<h2>'+t('计算过程','Calculation','របៀបគណនា')+'</h2>';
  if(result.error){
    put('price','—');
    put('tag',result.error==='input'?t('待填写','Pending','រង់ចាំ'):messages.consult);
    put('details',heading+messages[result.error]);
    return;
  }
  const {kind,quantity,rate,volume,equivalent,dimensional,density,total}=result;
  const express=kind==='express', unit=express?' kg':' m³';
  const fmt=n=>Number(n.toPrecision(8));
  const tags={
    express:t('快递件','Express','កញ្ចប់បញ្ញើ'),
    heavy:t('重货','Heavy freight','ទំនិញធ្ងន់'),
    bulk:t('普货优惠价','Volume rate','តម្លៃបញ្ចុះ'),
    standard:t('普货物流','General freight','ទំនិញធម្មតា')
  };
  put('tag',tags[kind]||selected('goods'));
  put('price','$'+total.toFixed(2));
  const dims=[x.length,x.width,x.height].join(' × ');
  const steps=[
    [t('实际体积','Volume','មាឌ'),dims+' ÷ 1,000,000 = '+fmt(volume)+' m³'],
    express?[t('体积重','Volumetric weight','ទម្ងន់មាឌ'),dims+' ÷ 6,000 ≈ '+fmt(dimensional)+' kg']:
      [t('实重换算','Weight equivalent','បម្លែងទម្ងន់'),x.weight+' ÷ 1,000 = '+fmt(equivalent)+' m³'],
    [t('计费依据','Chargeable basis','មូលដ្ឋានគិតថ្លៃ'),(express?'max('+x.weight+', '+fmt(dimensional)+', 0.1)':'max('+fmt(volume)+', '+fmt(equivalent)+')')+' = '+fmt(quantity)+unit],
    [t('适用单价','Unit rate','តម្លៃឯកតា'),'$'+rate.toFixed(2)+' /'+unit]
  ];
  if(kind==='promo') steps.splice(2,0,[t('密度','Density','ដង់ស៊ីតេ'),x.weight+' ÷ '+fmt(volume)+' = '+fmt(density)+' kg/m³']);
  const basis=express&&quantity<1?fmt(quantity*1000)+' g ÷ 1,000':fmt(quantity);
  put('details',heading+steps.map(([k,v])=>'<div class="step"><b>'+k+'</b><div>'+v+'</div></div>').join('')+
    '<div class="amount"><span>'+basis+' × $'+rate.toFixed(2)+'</span><b>$'+total.toFixed(2)+'</b></div><p class="small">'+t('未含市区派送及额外装卸费。','City delivery and handling fees excluded.','មិនរាប់បញ្ចូលថ្លៃដឹកក្នុងក្រុង និងលើកដាក់។')+'</p>');
}
el('form').oninput=update;
el('form').onreset=()=>queueMicrotask(update);
el('form').onsubmit=e=>{
  e.preventDefault();
  update();
  if(matchMedia('(max-width:840px)').matches) document.querySelector('aside').scrollIntoView({behavior:'smooth'});
};
function sync(){
  const query=new URLSearchParams(location.search).get('lang');
  let lang=LodaUI.lang;
  try { if(localStorage.getItem('freight:zh')===lang) lang='zh'; } catch {}
  el('lang').value=languages.indexOf(languages.includes(query)?query:lang);
  render();
}
el('lang').onchange=()=>{
  const lang=languages[el('lang').value];
  try {
    if(lang==='zh') localStorage.setItem('freight:zh',LodaUI.lang);
    else localStorage.removeItem('freight:zh');
  } catch {}
  if(lang!=='zh') LodaUI.set({lang});
  render();
};
el('theme').onclick=()=>{
  LodaUI.set({theme:LodaUI.theme==='dark'?'light':'dark'});
  render();
};
window.addEventListener('storage',sync);
sync();
