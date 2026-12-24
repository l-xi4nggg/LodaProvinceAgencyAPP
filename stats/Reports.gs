// Same range and aggregation code for the private Apps Script and local preview.
const periods_ = {today:1, yesterday:1, week:7, month:30};
const dayMs_ = 86400000, offset_ = 7 * 3600000;
function dateKey_(ms) { return new Date(ms + offset_).toISOString().slice(0,10); }
function range_(period, today) {
  if (!Object.prototype.hasOwnProperty.call(periods_,period)) throw Error('日期范围无效');
  const end = Date.parse(today+'T00:00:00+07:00') - (period==='yesterday' ? dayMs_ : 0);
  const dates = Array.from({length:periods_[period]},(_,i)=>dateKey_(end-(periods_[period]-i-1)*dayMs_));
  return {dates,startDate:dates[0],endDate:dates[dates.length-1]};
}
function dayRecord_(date, values) {
  if (!values) return {date};
  const [visitors,visits,views,downloaders,downloads,logins] = values;
  return {date,visitors,visits,views,downloaders,downloads,logins};
}
function gaQuery_(range, kind) {
  const dims = kind==='daily'? ['date','eventName'] : kind==='popular'? ['customEvent:material_key']:['eventName'];
  const values = kind==='popular'?['library_download_item']:['page_view','session_start','asset_download','library_login'];
  return {
    dateRanges:[{startDate:range.startDate,endDate:range.endDate}],
    dimensions:dims.map(name=>({name})),metrics:[{name:'eventCount'},{name:'totalUsers'}],
    dimensionFilter:{filter:{fieldName:'eventName',inListFilter:{values,caseSensitive:true}}},
    limit:kind==='popular'?'10000':'150'
  };
}
function checkedRows_(report) {
  if (!report || report.error || report.metadata?.subjectToThresholding || report.metadata?.dataLossFromOtherRow ||
      report.metadata?.samplingMetadatas?.length || (report.rowCount||0) !== (report.rows||[]).length) {
    throw Error('报表不可用或结果不完整');
  }
  return (report.rows||[]).map(row=>{
    const [count,people]=row.metricValues.map(v=>Number(v.value));
    if (![count,people].every(n=>Number.isSafeInteger(n)&&n>=0)) throw Error('指标格式错误');
    return {keys:row.dimensionValues.map(v=>v.value),count,people};
  });
}
function overview_(range, daily, total) {
  function metrics(rows) {
    const m = new Map(rows.map(row=>[row.keys[row.keys.length-1],row]));
    if (!m.size) return null;
    return [m.get('page_view')?.people??null,m.get('session_start')?.count||0,
      m.get('page_view')?.count||0,m.get('asset_download')?.people||0,
      m.get('asset_download')?.count||0,m.get('library_login')?.people??null];
  }
  const rows=checkedRows_(daily);
  return {
    days:range.dates.map(date=>dayRecord_(date,metrics(rows.filter(r=>r.keys[0]===date.replace(/-/g,''))))),
    // Ask GA for unique users over the whole period. Summing DAU would double-count.
    totals:dayRecord_(null,metrics(checkedRows_(total)))
  };
}
function ranking_(report, catalog) {
  return checkedRows_(report).flatMap(({keys:[key],count,people})=>{
    if(!Object.prototype.hasOwnProperty.call(catalog,key))return [];
    const item=catalog[key];
    if(!/^(poster|set|video|guide)$/.test(item.type)||key!==item.type+':'+item.id)return [];
    return [{...item,count,people}];
  }).sort((a,b)=>b.people-a.people || b.count-a.count || a.id.localeCompare(b.id));
}
function activity_(range, records) {
  const agents=new Map(),dates=new Set(range.dates);
  for(const {alias,at,downloads} of records){
    const ms=Date.parse(at),n=Number(downloads);
    if(!Number.isFinite(ms)||!Number.isInteger(n)||n<0||n>10000||!/^AG-[0-9A-F]{10}$/.test(alias))continue;
    const date=dateKey_(ms);
    if(!dates.has(date))continue;
    if(!agents.has(alias))agents.set(alias,new Map());
    const days=agents.get(alias);
    if(!days.has(date)||ms>days.get(date).ms)days.set(date,{ms,n});
  }
  return [...agents].map(([alias,days])=>{
    const rows=[...days.values()];
    return {alias,active:rows.length,downloads:rows.reduce((sum,r)=>sum+r.n,0),
      last:new Date(Math.max(...rows.map(r=>r.ms))+offset_).toISOString().slice(0,16).replace('T',' ')};
  }).sort((a,b)=>b.active-a.active || b.downloads-a.downloads || b.last.localeCompare(a.last));
}
if(typeof module!=='undefined')module.exports={range_,dayRecord_,dateKey_,gaQuery_,overview_,ranking_,activity_};
