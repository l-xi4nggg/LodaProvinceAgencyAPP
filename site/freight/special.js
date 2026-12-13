// The special-goods selector is deliberately unselected until the user picks a product.
function specialFields() {
  const products = {
    '': t('请选择产品类型','Choose a product','ជ្រើសរើសប្រភេទផលិតផល'),
    electronics: t('电子产品（电脑主机等）','Electronics (desktop PCs)','អេឡិចត្រូនិក (កុំព្យូទ័រ)'),
    appliances: t('电器类（空调等）','Appliances (air conditioners)','គ្រឿងអគ្គិសនី (ម៉ាស៊ីនត្រជាក់)'),
    replica: t('仿牌','Replica goods','ទំនិញក្លែងម៉ាក'),
    alcohol: t('酒精类（啤酒、白酒等）','Alcoholic goods','ផលិតផលមានជាតិអាល់កុល'),
    battery: t('电池、电瓶及带电池产品','Batteries & battery-powered goods','ថ្ម អាគុយ និងផលិតផលមានថ្ម'),
    phone: t('手机','Mobile phones','ទូរសព្ទដៃ'),
    vehicle: t('电动车（整车含电池）','Electric vehicle with battery','យានយន្តអគ្គិសនីមានថ្ម'),
    separated: t('电动车（车与电池已分开）','Electric vehicle • battery separate','យានយន្តអគ្គិសនីបំបែកថ្ម'),
    hazardous: t('液体 / 危险品','Liquids / hazardous goods','វត្ថុរាវ / ទំនិញគ្រោះថ្នាក់'),
    mildLiquid: t('非毒性化工液体','Non-toxic chemical liquids','សារធាតុគីមីរាវគ្មានជាតិពុល'),
    chemicalLiquid: t('化工液体（需 MSDS）','Chemical liquids (MSDS)','សារធាតុគីមីរាវ (MSDS)'),
    powder: t('化工粉末（需 MSDS）','Chemical powders (MSDS)','ម្សៅគីមី (MSDS)'),
    machinery: t('机械类 / 重金属材料','Machinery / heavy metals','គ្រឿងចក្រ / លោហធាតុធ្ងន់'),
    other: t('其他特殊货','Other special cargo','ទំនិញពិសេសផ្សេងទៀត')
  };
  return `<div id="specialFields" hidden>
    <div class="productRow">
      <label class="category">${t('货物分类','Cargo category','ប្រភេទទំនិញពិសេស')}
        <select class="box" id="product" required>
          ${Object.entries(products).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')}
        </select>
      </label>
      <label>${t('货物名称','Item name','ឈ្មោះទំនិញ')} <span class="small">${t('选填','Optional','មិនចាំបាច់')}</span>
        <span class="box"><input id="cargoName" type="text" maxlength="80" autocomplete="off" placeholder="${t('填写实际货名','Enter the item name','បញ្ចូលឈ្មោះទំនិញ')}"></span>
      </label>
      <label>${t('单次数量','Quantity','ចំនួនក្នុងមួយលើក')} <span id="countStatus" class="small"></span>
        <span class="box"><input type="number" inputmode="numeric" min="1" step="1" id="count" aria-describedby="terms" placeholder="${t('件数','Units','ចំនួន')}"></span>
      </label>
      <label class="batteryWeight" hidden>${t('电池实重','Battery weight','ទម្ងន់ថ្ម')}
        <span class="box"><input type="number" inputmode="decimal" min="0" step="any" id="batteryWeight" required><span>kg</span></span>
      </label>
    </div>
    <div id="terms" aria-live="polite"></div>
  </div>`;
}

function specialMessage(code) {
  return ({
    specialRoute:t('特殊货仅有佛山至金边的报价，其他线路请咨询 LODA。','Special rates only cover Foshan to Phnom Penh. Ask LODA for other routes.','មានតម្លៃពិសេសតែពីហ្វូសានទៅភ្នំពេញ។ ផ្លូវផ្សេងសូមទាក់ទង LODA។'),
    chooseProduct:t('请选择产品类型查看报价。','Choose a product to see its rates.','សូមជ្រើសរើសប្រភេទផលិតផលដើម្បីមើលតម្លៃ។'),
    count:t('请输入本批货物的总件数，须为正整数。','Enter a positive whole number of items.','សូមបញ្ចូលចំនួនសរុបជាលេខគត់ធំជាងសូន្យ។'),
    limit:t('已达到单次数量限制，请先咨询 LODA 确认能否承运。','Shipment limit reached. Ask LODA to confirm acceptance.','ចំនួនដល់កម្រិតកំណត់។ សូមសួរ LODA មុនពេលផ្ញើ។'),
    batteryWeight:t('请单独填写电池实重。','Enter the battery weight separately.','សូមបញ្ចូលទម្ងន់ថ្មដាច់ដោយឡែក។')
  })[code];
}

function productNote(x, tariff) {
  if (tariff.limitExclusive) return t(
    '单次须少于 '+tariff.limitExclusive+' 台。重量和尺寸按整批包裹填写。',
    'Fewer than '+tariff.limitExclusive+' units per shipment. Enter total packed weight and dimensions.',
    'តិចជាង '+tariff.limitExclusive+' គ្រឿងក្នុងមួយលើក។ បញ្ចូលទម្ងន់ និងទំហំកញ្ចប់សរុប។');
  if (tariff.generalBelow) return t(
    '少于 '+tariff.generalBelow+' 个按普货计费，最低 $'+tariff.generalMinimum+'。达到该数量按仿牌计费。请填整批重量和尺寸。',
    'Below '+tariff.generalBelow+' items, general rates apply ($'+tariff.generalMinimum+' minimum). Otherwise replica rates apply. Enter total packed weight and dimensions.',
    'តិចជាង '+tariff.generalBelow+' ដុំ គិតតាមតម្លៃធម្មតា (អប្បបរមា $'+tariff.generalMinimum+')។ ចាប់ពីចំនួននេះគិតតាមតម្លៃទំនិញក្លែងម៉ាក។ សូមបញ្ចូលទម្ងន់ និងទំហំសរុប។');
  switch (x.product) {
    case 'phone': return t('快递按计费重量计价，不设 100 g 起点。','No 100 g weight floor for phone parcels.','ទូរសព្ទមិនកំណត់អប្បបរមា 100 g ទេ។');
    case 'battery': return t('如充电宝、手持电机、太阳能灯。手机、电动车请选对应类型。','Includes power banks, handheld motors and solar lights. Select phones and electric vehicles separately.','ឧទាហរណ៍ ថ្មសាកបម្រុង ម៉ូទ័រកាន់ដៃ និងអំពូលសូឡា។ សូមជ្រើសទូរសព្ទ និងយានយន្តអគ្គិសនីដាច់ដោយឡែក។');
    case 'vehicle': return t('整车含电池按体积计费。如需拆卸，费用及责任须另与佛山仓确认。','The complete vehicle is billed by volume. Confirm any removal fee and liability with Foshan first.','រថយន្តមានថ្មគិតតាមមាឌ។ ថ្លៃដោះថ្ម និងការទទួលខុសត្រូវសូមបញ្ជាក់ជាមួយឃ្លាំងហ្វូសាន។');
    case 'separated': return t('下方只填车身重量和尺寸，不含电池。拆卸费另议。','Use body weight and dimensions below, excluding the battery. Removal fees are separate.','បញ្ចូលទម្ងន់ និងទំហំតួយានយន្តដោយមិនរាប់ថ្ម។ ថ្លៃដោះថ្មគិតដោយឡែក។');
    case 'hazardous': return t('如机油、香水及危险化学品。须先确认能否承运。','Includes motor oil, perfume and hazardous chemicals. Confirm acceptance first.','ដូចជា ប្រេងម៉ាស៊ីន ទឹកអប់ និងគីមីគ្រោះថ្នាក់។ សូមបញ្ជាក់មុនផ្ញើ។');
    case 'mildLiquid': return t('如洗衣液、洗发水、洗车液、洗涤剂、洗手液。','Includes laundry liquid, shampoo, car wash, detergent and hand soap.','ដូចជា ទឹកបោកខោអាវ សាប៊ូកក់សក់ ទឹកលាងរថយន្ត និងសាប៊ូលាងដៃ។');
    case 'chemicalLiquid':
    case 'powder': return (x.product==='chemicalLiquid'?t('包括油漆和胶水。','Includes paint and glue. ','រួមទាំងថ្នាំលាប និងកាវ។ '):'')+t('须提供 MSDS。','MSDS required.','ត្រូវផ្ដល់ MSDS។');
    case 'machinery': return t(
      '单边超过 1.5 m 属大型机器（冰箱、电视机等家电除外）。电缆、铁、铜、铝等无法提供许可证时另收 '+tariff.documentFeeCNY+' 元人民币文件费，未计入估算。铝合金门窗请先与佛山仓确认许可要求。',
      'A side over 1.5 m counts as large machinery, excluding home appliances. Cables and metals without a permit incur a CNY '+tariff.documentFeeCNY+' document fee, excluded here. Check permits for aluminum windows and doors with Foshan.',
      'ម៉ាស៊ីនធំមានជ្រុងលើស 1.5 m លើកលែងគ្រឿងប្រើប្រាស់ក្នុងផ្ទះ។ ខ្សែកាប និងលោហៈគ្មានអាជ្ញាបណ្ណគិតថ្លៃឯកសារ '+tariff.documentFeeCNY+' យ័នបន្ថែម។ សូមសួរឃ្លាំងហ្វូសានអំពីអាជ្ញាបណ្ណទ្វារ និងបង្អួចអាលុយមីញ៉ូម។');
    default: return '';
  }
}

function updateSpecialFields(x) {
  const active = x.goods === 'special';
  const sea = active && x.mode === 'sea';
  const {tariff, error, useGeneral} = active ? specialTerms(x, freightPrices) : {};
  el('specialFields').hidden = !active;
  el('product').disabled = !active;
  el('product').dataset.previous = x.product;
  const required=!!(tariff?.limitExclusive || tariff?.generalBelow);
  el('count').required=required;
  el('countStatus').textContent=required?t('必填','Required','ចាំបាច់'):t('选填','Optional','មិនចាំបាច់');
  for (const [id, visible] of [['cargoName',sea],['count',sea || required],['batteryWeight',tariff?.batteryPerKg]]) {
    el(id).disabled = !visible;
    el(id).closest('label').hidden = !visible;
  }
  const summary=[];
  if(sea && x.cargoName.trim()) summary.push(x.cargoName.trim());
  if(!el('count').disabled && Number.isSafeInteger(x.count) && x.count>0){
    summary.push(t('数量 ','Quantity ','ចំនួន ')+x.count);
  }
  el('cargoSummary').textContent=summary.join(' · ');
  el('cargoSummary').hidden=!summary.length;
  const invalid=error==='limit' || (error==='count' && x.count!==undefined);
  el('terms').classList.toggle('invalid',invalid);
  el('count').setAttribute('aria-invalid',String(invalid));
  if (!active) return;
  if (!tariff) {
    el('terms').textContent = error==='specialRoute' ? specialMessage(error)
      : x.mode==='road' ? t('陆运仅列电子产品（电脑主机）。其他类型请咨询 LODA。','Only electronics (desktop PCs) are listed for road. Ask LODA about other items.','ផ្លូវគោកមានតែអេឡិចត្រូនិក (កុំព្យូទ័រ)។ ប្រភេទផ្សេងសូមសួរ LODA។')
      : specialMessage(error) || t('请咨询 LODA','Contact LODA','សូមទាក់ទង LODA');
    return;
  }
  const rates = [];
  if (useGeneral) {
    rates.push(t('本批按普货计费','General rates apply','គិតតាមតម្លៃធម្មតា'));
  } else if (!error || error==='batteryWeight') {
    if (tariff.express) rates.push(t('快递','Express','បញ្ញើ')+' $'+tariff.express.toFixed(2)+'/kg');
    rates.push((tariff.batteryPerKg?t('车身','Body','តួយានយន្ត'):t('物流','Freight','ដឹកតាមមាឌ'))+' $'+tariff.freight+'/m³');
    if (tariff.batteryPerKg) rates.push(t('电池','Battery','ថ្ម')+' $'+tariff.batteryPerKg.toFixed(2)+'/kg');
    if (tariff.minimum) rates.push(t('最低','Minimum','អប្បបរមា')+' $'+tariff.minimum.toFixed(2));
  }
  const notes = [productNote(x, tariff)];
  if(sea && !required && !tariff.batteryPerKg){
    notes.push(t('重量和尺寸按整批货物填写，数量不重复计费。',
      'Enter the packed weight and dimensions for the whole shipment. Quantity does not multiply the charge.',
      'បញ្ចូលទម្ងន់ និងទំហំកញ្ចប់សរុប។ ថ្លៃដឹកមិនគុណនឹងចំនួនទៀតទេ។'));
  }
  if(invalid) notes.push(specialMessage(error));
  put('terms', (rates.length?'<b>'+rates.join(' · ')+'</b>':'')+notes.filter(Boolean).map(note=>'<div>'+note+'</div>').join(''));
}
