// Selection is scoped to one dialog session. It never changes the page filters.
(() => {
  'use strict';
  const labels = {
    km: {
      open:'ទាញយកមេឌៀ', tab:'ប្រភេទមេឌៀ', group:'ក្រុម', type:'ក្រុមរង',
      library:'បណ្ណាល័យទាំងមូល', all:'ជ្រើសទាំងអស់', selected:'បានជ្រើស', review:'មើលជម្រើស',
      back:'ត្រឡប់', clear:'សម្អាត', zip:'ទាញយក ZIP', search:'ស្វែងរកតាមកូដ ឬឈ្មោះ…',
      split:'ទាញយកជា ZIP តូចៗ', parts:'ឯកសារធំ។ ទាញយកកញ្ចប់ ZIP ម្តងមួយៗ។',
      stream:'ជ្រើសទីតាំងរក្សាទុកឯកសារ ZIP មួយ។', packing:'កំពុងរៀបចំ ZIP', done:'បានរៀបចំឯកសារ ZIP រួចរាល់។',
      failed:'មិនអាចបង្កើត ZIP បានទេ។ សូមពិនិត្យការតភ្ជាប់ ហើយព្យាយាមម្ដងទៀត។',
      external:'ឯកសារខាងក្រៅត្រូវទាញយកដាច់ដោយឡែកពីកាត។',
      fallback:'មិនអាចរក្សាទុកជា ZIP តែមួយបានទេ។ សូមទាញយកជាកញ្ចប់តូចៗ។',
      changed:'បញ្ជីបានផ្លាស់ប្ដូរ។ សូមពិនិត្យជម្រើសម្ដងទៀត។'
    },
    zh: {
      open:'下载素材', tab:'素材类型', group:'分类', type:'子分类',
      library:'整个素材库', all:'全选当前结果', selected:'已选', review:'查看已选',
      back:'返回列表', clear:'清空', zip:'下载 ZIP', search:'搜索编号或名称…',
      split:'分成多个较小的 ZIP 下载', parts:'文件较大，将分成多个独立 ZIP，请逐包下载。',
      stream:'文件较大，请选一个保存位置，直接写入一个 ZIP。', packing:'正在打包', done:'ZIP 已生成，请查看浏览器下载记录或所选位置。',
      failed:'打包失败，请检查网络和存储空间后重试。', external:'外部素材请在原卡片单独下载。',
      fallback:'无法保存为一个 ZIP，已切换为分包下载。',
      changed:'素材有更新，请重新核对已选内容。'
    },
    en: {
      open:'Download media', tab:'Media type', group:'Category', type:'Subcategory',
      library:'Entire library', all:'Select all results', selected:'Selected', review:'View selected',
      back:'Back to list', clear:'Clear', zip:'Download ZIP', search:'Search by code or name…',
      split:'Download as smaller ZIPs', parts:'Large selection. Download each ZIP separately.',
      stream:'Choose a location to save one large ZIP file.', packing:'Preparing ZIP', done:'ZIP ready. Check downloads or your chosen folder.',
      failed:'Could not create ZIP. Check your connection and free space, then try again.',
      external:'Download external files individually from their cards.',
      fallback:'Could not save a single file. Download the smaller ZIPs instead.',
      changed:'The library changed. Please review your selection.'
    }
  };

  const partLimit = 60 * 1024 * 1024;
  function plan(entries, canStream) {
    const known = entries.every(e => e.size > 0);
    const bytes = known ? entries.reduce((sum,e) => sum + e.size,0) : null;
    // ZIP32 and a safety margin for file names and directory records.
    if (canStream && bytes > partLimit && bytes < 4000000000 && entries.length < 60000) {
      return {bytes, stream:true, parts:[entries]};
    }
    const parts = [];
    let size = 0;
    for (const entry of entries) {
      // An original of unknown size gets its own archive in an unpackaged preview.
      const cost = entry.size || partLimit;
      if (!parts.length || size + cost > partLimit || parts.at(-1).length >= 60000) {
        parts.push([]);
        size = 0;
      }
      parts.at(-1).push(entry);
      size += cost;
    }
    return {bytes, stream:false, parts};
  }

  function fileFor(item, base) {
    if (item.deleted) return null;
    if (typeof item.text === 'string' && !item.url) {
      return {name:item.code + '.txt', text:item.text, size:new TextEncoder().encode(item.text).length};
    }
    if (!item.url) return null;
    let url;
    try { url = new URL(item.download || item.url,base); } catch { return null; }
    if (!/^https?:$/.test(url.protocol)) return null;
    if (url.origin !== new URL(base).origin && !(typeof ImageHost !== 'undefined' && ImageHost.isHosted(url.href))) return null;
    const file = item.file || url.pathname.split('/').pop();
    const name = item.code && !file.startsWith(item.code) ? item.code + '_' + file : file;
    return {name, url:url.href, size:item.bytes,...(item.mirror?{mirror:item.mirror}:{})};
  }

  function readable(bytes) {
    const unit = bytes >= 1e9 ? 'GB' : bytes >= 1e6 ? 'MB' : 'KB';
    return (bytes / ({GB:1e9,MB:1e6,KB:1e3})[unit]).toFixed(1) + ' ' + unit;
  }

  function init({UI,mediaViews,categories,posterTypeLabels,captionLabels,current,rows,warehouses}) {
    // Covers are a second view of existing posters, not additional files.
    const distinctCategories = categories.filter(k => k !== mediaViews.covers);
    const $ = id => document.getElementById('batch'+id);
    const dialog = $('Dialog'), open = $('Open'), tab = $('Category'), group = $('Group'), type = $('Type');
    if (!dialog?.showModal || !window.LodaZip) return;
    const search = $('Search'), grid = $('Grid'), all = $('All'), review = $('Review');
    const download = $('Download'), notice = $('Notice'), progress = $('Progress');
    const scroller = dialog.querySelector('.batch-scroll');
    const chosen = new Map();
    const key = item => item.id || 'caption:'+item.code;
    const file = item => fileFor(item,location.href);
    let text, matches = [], visible = [], rendered = 0, reviewing = false;
    let job, part = 0, controller;
    function options(select,values,label,value) {
      select.replaceChildren(...values.map(k => new Option(label(k),k)));
      select.parentElement.hidden = values.length < 2;
      if (values.includes(value)) select.value = value;
    }
    function types(value) {
      const keys = tab.value === mediaViews.posters ? Collections.posterTypes(group.value) : [];
      options(type,keys,k => posterTypeLabels[k][UI.lang],value || 'all');
    }
    function groups(value,sub) {
      const keys = Collections.sections(tab.value).filter(k =>
        tab.value !== mediaViews.videos || k !== 'P' || rows(tab.value,k,'').length);
      options(group,keys,k => k === 'all' ? UI.t('all') : Collections.label(k,tab.value,UI.lang),value || 'all');
      types(sub);
      const hint = tab.value === mediaViews.profiles ? UI.t('searchProfile') :
        tab.value === mediaViews.captions ? captionLabels[UI.lang].search : text.search;
      search.placeholder = hint;
      search.setAttribute('aria-label',hint);
    }
    function translate(state) {
      text = labels[UI.lang];
      $('OpenLabel').textContent = $('Title').textContent = text.open;
      $('Close').setAttribute('aria-label',UI.t('close'));
      $('CategoryLabel').textContent = text.tab;
      $('GroupLabel').textContent = text.group;
      $('TypeLabel').textContent = text.type;
      $('SplitLabel').textContent = text.split;
      $('More').textContent = UI.t('more');
      $('Empty').textContent = UI.t('noResults');
      progress.setAttribute('aria-label',text.packing);
      const tabs = [...categories,'*'];
      if (state.category === mediaViews.all) tabs.unshift(mediaViews.all);
      options(tab,tabs,k => k === '*' ? text.library : k === mediaViews.all ? UI.t('mediaTab') : UI.t(k),state.category);
      groups(state.group,state.type);
      search.value = state.query;
    }
    function results() {
      if (tab.value === '*') return distinctCategories.flatMap(k => rows(k,'all',search.value));
      const items = rows(tab.value,group.value || 'all',search.value);
      if (!type.value || type.value === 'all') return items;
      const types = Collections.posterTypes(group.value);
      return items.filter(item => {
        return Collections.itemTypes(item,group.value).some(bucket =>
          (bucket !== 'all' && types.includes(bucket) ? bucket : 'other') === type.value);
      });
    }
    function tile(item) {
      const label = document.createElement('label'), check = document.createElement('input');
      const title = document.createElement('span'), preview = document.createElement('span');
      const caption = !item.url;
      let name = caption ? item.code + ' · ' + Collections.translatedName(item,UI.lang) : Collections.title(item,UI.lang);
      if (item.category === mediaViews.profiles) {
        const codes = warehouses(item).map(b => b.code);
        if (codes.length) name = codes.join(', ') + ' · ' + name;
      }
      title.textContent = label.title = name;
      title.className = 'batch-name';
      preview.className = 'batch-preview';
      preview.setAttribute('aria-hidden','true');
      if (caption) {
        const snippet = document.createElement('span');
        snippet.textContent = item.text;
        preview.append(snippet);
      } else {
        const src = item.video ? item.poster : item.thumbnail || item.url;
        if (src) {
          const image = document.createElement('img');
          image.loading = 'lazy';
          image.alt = '';
          image.src = src;
          preview.append(image);
        }
        if (item.video) preview.classList.add('batch-video');
      }
      check.type = 'checkbox';
      check.checked = chosen.has(key(item));
      check.disabled = !file(item);
      if (check.disabled) label.title = text.external;
      check.onchange = () => {
        if (check.checked) chosen.set(key(item),item);
        else chosen.delete(key(item));
        part = 0;
        if (reviewing) display(true);
        else update();
      };
      label.append(check,preview,title);
      return label;
    }
    function more() {
      const next = visible.slice(rendered,rendered+40);
      grid.append(...next.map(tile));
      rendered += next.length;
      $('More').hidden = rendered >= visible.length;
    }
    function display(keepPosition=false) {
      if (!chosen.size) reviewing = false;
      if (!reviewing) matches = results();
      visible = reviewing ? Array.from(chosen.values()) : matches;
      const show = keepPosition ? Math.min(rendered,visible.length) : 0;
      grid.replaceChildren();
      rendered = 0;
      do { more(); } while (rendered < show);
      $('Empty').hidden = !!visible.length;
      if (!keepPosition) scroller.scrollTop = 0;
      update();
    }
    function update() {
      const available = matches.filter(file);
      const count = available.filter(item => chosen.has(key(item))).length;
      all.checked = available.length > 0 && count === available.length;
      all.indeterminate = count > 0 && count < available.length;
      all.disabled = !available.length || reviewing;
      all.parentElement.hidden = reviewing;
      $('AllLabel').textContent = text.all+' ('+available.length+')';
      review.textContent = reviewing ? text.back : text.review;
      review.disabled = chosen.size === 0;
      review.setAttribute('aria-pressed',String(reviewing));
      dialog.classList.toggle('batch-reviewing',reviewing);
      $('Count').textContent = text.selected+' '+chosen.size;
      $('Clear').disabled = download.disabled = chosen.size === 0;
      $('Clear').textContent = text.clear;
      const entries = Array.from(chosen.values(),file);
      const preferred = plan(entries,typeof window.showSaveFilePicker === 'function');
      $('SplitChoice').hidden = !preferred.stream || !!controller || part > 0;
      job = preferred.stream && $('Split').checked ? plan(entries,false) : preferred;
      $('Size').textContent = job.bytes ? '≈ '+readable(job.bytes) : '';
      const split = job.parts.length > 1;
      const step = (part+1)+'/'+job.parts.length;
      download.textContent = text.zip + (split ? ' · '+step : '');
      notice.textContent = job.stream ? text.stream : split ? text.parts : available.length < matches.length ? text.external : '';
      notice.classList.remove('danger');
    }
    function resetList() {
      search.value = '';
      reviewing = false;
      display();
    }
    tab.onchange = () => { groups(); resetList(); };
    group.onchange = () => { types(); resetList(); };
    type.onchange = resetList;
    search.oninput = () => display();
    review.onclick = () => { reviewing = !reviewing; display(); };
    $('More').onclick = more;
    $('Split').onchange = () => { part = 0; update(); };
    all.onchange = () => {
      for (const item of matches) {
        if (!file(item)) continue;
        if (all.checked) chosen.set(key(item),item);
        else chosen.delete(key(item));
      }
      part = 0;
      grid.querySelectorAll('input').forEach((node,i) => { node.checked = chosen.has(key(visible[i])); });
      update();
    };
    function clearSelection() {
      chosen.clear();
      part = 0;
      if (reviewing) display();
      else {
        grid.querySelectorAll('input').forEach(node => { node.checked = false; });
        update();
      }
    }
    $('Clear').onclick = () => controller ? controller.abort() : clearSelection();
    function saveBlob(blob,name) {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = name;
      dialog.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href),30000);
    }
    async function start() {
      if (controller || !chosen.size) return;
      const {stream,parts} = job;
      window.trackAssetDownload?.("batch", parts[part].length);
      const suffix = parts.length > 1 ? '-'+(part+1)+'-of-'+parts.length : '';
      const name = 'LODA-'+chosen.size+suffix+'.zip';
      const {signal} = controller = new AbortController();
      scroller.inert = true;
      $('SplitChoice').hidden = true;
      download.disabled = true;
      $('Clear').textContent = UI.t('cancel');
      $('Clear').focus();
      progress.hidden = false;
      progress.max = parts[part].length;
      const onProgress = (done,total) => {
        progress.value = done;
        notice.textContent = text.packing+' · '+done+'/'+total;
      };
      notice.classList.remove('danger');
      onProgress(0,progress.max);
      let writable, message, failed = false;
      try {
        if (stream) {
          const handle = await window.showSaveFilePicker({
            suggestedName:name,types:[{description:'ZIP',accept:{'application/zip':['.zip']}}]
          });
          signal.throwIfAborted();
          writable = await handle.createWritable();
        }
        const blob = await window.LodaZip.create(parts[part],{signal,writable,onProgress});
        signal.throwIfAborted();
        if (stream) await writable.close();
        else saveBlob(blob,name);
        if (++part === parts.length) {
          clearSelection();
          message = text.done;
        }
      } catch (error) {
        if (writable) await writable.abort().catch(()=>{});
        if (!signal.aborted && error.name !== 'AbortError') {
          if (stream && (!writable || error.name === 'QuotaExceededError')) {
            $('Split').checked = true;
            message = text.fallback;
          }
          else {
            failed = true;
            message = text.failed;
          }
        }
      } finally {
        controller = null;
        scroller.inert = false;
        progress.hidden = true;
        update();
        if (signal.reason === 'changed') message = text.changed;
        if (message) notice.textContent = message;
        if (failed) {
          notice.classList.add('danger');
          download.textContent = UI.t('retry');
        }
        (chosen.size ? download : $('Close')).focus();
      }
    }
    download.onclick = start;
    open.onclick = () => {
      reviewing = $('Split').checked = false;
      chosen.clear();
      part = 0;
      translate(current());
      display();
      dialog.showModal();
      scroller.scrollTop = 0;
    };
    dialog.oncancel = event => {
      if (controller) { event.preventDefault(); controller.abort(); }
    };
    $('Close').onclick = () => controller ? controller.abort() : dialog.close();
    dialog.onclose = () => { if (dialog.open) return; chosen.clear(); grid.replaceChildren(); matches = visible = []; job = null; };
    function refresh() {
      $('OpenLabel').textContent = labels[UI.lang].open;
      if (!dialog.open) return;
      // A late catalogue response can withdraw an item while the picker is open.
      const fresh = new Map(distinctCategories.flatMap(k => rows(k,'all','')).map(item => [key(item),item]));
      let changed = false;
      for (const [id,item] of chosen) {
        const next = fresh.get(id);
        if (!next || !file(next) || file(next).url !== file(item).url) {
          chosen.delete(id);
          changed = true;
        } else chosen.set(id,next);
      }
      if (controller && !changed) return;
      if (changed) {
        part = 0;
        controller?.abort('changed');
      }
      translate({category:tab.value,group:group.value,type:type.value,query:search.value});
      display(true);
      if (changed) {
        notice.textContent = text.changed;
        if (controller) download.disabled = true;
      }
    }
    refresh();
    open.hidden = false;
    return {refresh};
  }

  if (typeof module !== 'undefined') module.exports = {plan,fileFor};
  else window.LodaBatch = {init};
})();
