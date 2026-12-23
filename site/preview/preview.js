(function () {
  'use strict';

  const STORAGE_KEY = 'loda_preview_v1';
  const AUDIO_FILES = {
    today: 'audio/km_today_guide.mp3',
    steps: 'audio/km_after_save_steps.mp3',
    continue: 'audio/km_continue_last.mp3',
    byDate: 'audio/km_by_date.mp3'
  };

  const I18N = {
    km: {
      brandSub: 'ភ្នាក់ងារខេត្ត',
      navMedia: 'រូបភាព',
      navBranches: 'សាខា',
      navCommunity: 'សហគមន៍',
      navFreight: 'ថ្លៃដឹក',
      voiceBtn: 'ស្តាប់ណែនាំ',
      guideBtn: 'វីដេអូបង្រៀន',
      qToday: 'ផុសថ្ងៃនេះ (៣ រូប)',
      qContinue: 'បន្តពីលើកមុន',
      qByDate: 'តាមថ្ងៃថ្មីៗ',
      qPosted: 'ផុសហើយ',
      shuffleBtn: 'ប្តូររូបថ្មី',
      searchPlaceholder: 'ស្វែងរកតាមកូដ ឬពាក្យ...',
      hidePosted: 'លាក់រូបផុសហើយ',
      kmOnly: 'រូបភាសាខ្មែរ',
      shareLink: 'ចែករំលែកតំណ',
      resetPosted: 'សម្អាត',
      primaryAction: 'យករូប + ចម្លងអត្ថបទ',
      primaryDone: '✓ ផុសហើយ (យកម្តងទៀត)',
      copyOnly: 'ចម្លងអត្ថបទ',
      previewBtn: 'មើលធំ',
      undoPosted: 'ដកសម្គាល់',
      badgeNew: 'ថ្មី',
      badgeDone: '✓ ផុសហើយ',
      todaySlot: 'ថ្ងៃនេះ',
      retryImage: 'ផ្ទុករូបម្តងទៀត',
      listenSteps: 'ចុចស្តាប់ការណែនាំជាសំឡេងខ្មែរ',
      copiedCaption: 'អត្ថបទដែលបានចម្លង៖',
      nativeShare: 'ចែករំលែកទៅ FB/TG',
      gotIt: 'យល់ហើយ',
      guideTitle: 'របៀបប្រើប្រាស់ក្នុង ១ នាទី',
      vToday: 'ស្តាប់របៀបផុស ៣ រូបថ្ងៃនេះ',
      vContinue: 'ស្តាប់របៀបបន្តពីលើកមុន',
      vByDate: 'ស្តាប់របៀបរករូបតាមថ្ងៃ',
      vSteps: 'ស្តាប់ ៣ ជំហានផុសលើ Facebook',
      guideNote: 'ចុចប៊ូតុងពណ៌បៃតងលើរូបណាមួយ ប្រព័ន្ធនឹងរក្សាទុករូប និងចម្លងអត្ថបទដោយស្វ័យប្រវត្តិ ហើយលាក់រូបដែលផុសរួច មិនបាច់ចាំកូដឡើយ។',
      stepTitle: 'រួចរាល់! ផុសតាម ៣ ជំហានងាយៗ',
      steps: [
        '១. រូបភាពបានរក្សាទុក ហើយអត្ថបទបានចម្លងរួចហើយ',
        '២. បើកកម្មវិធី Facebook Page របស់អ្នក',
        '៣. ជ្រើសរូបភាព រួចចុច Paste អត្ថបទ ហើយផុសភ្លាម'
      ],
      progress: (n) => `ថ្ងៃនេះផុសបាន ${n} / 3 រូប`,
      continueQuick: (code) => `បន្តពី ${code}`,
      ctxToday: (total) => `ជ្រើសរើស ៣ រូបល្អបំផុតសម្រាប់ថ្ងៃនេះ (នៅសល់ ${total} រូបមិនទាន់ផុស)`,
      ctxContinue: (code, total) => code
        ? `រៀបតាមលំដាប់កូដមិនឲ្យច្រឡំ — លើកមុនដល់ ${code} (នៅសល់ ${total} រូប)`
        : `រៀបតាមលំដាប់កូដ A01 → U76 (នៅសល់ ${total} រូប)`,
      ctxByDate: (d, n) => `ថ្ងៃទី ${d} — មាន ${n} រូប/វីដេអូ`,
      ctxPosted: (n) => `រូបដែលអ្នកបានចុចយកទៅផុស (${n} រូប)`,
      loadMore: (rem) => `មើលបន្ថែមទៀត (នៅសល់ ${rem})`,
      emptyDone: 'អបអរសាទរ! អ្នកបានផុសរួចរាល់ហើយ',
      emptyReset: 'បង្ហាញរូបទាំងអស់',
      copiedToast: 'បានចម្លងអត្ថបទរួចរាល់!',
      linkToast: 'បានចម្លងតំណភ្ជាប់រួចរាល់!',
      groups: {
        all: 'ទាំងអស់',
        L: 'ក្នុងស្រុក',
        S: 'ទិញពីចិន',
        E: 'ដឹកជញ្ជូន',
        P: 'ផលិតផល',
        video: 'វីដេអូ'
      }
    },
    zh: {
      brandSub: '省代发帖助手',
      navMedia: '媒体库',
      navBranches: '查网点',
      navCommunity: '共享区',
      navFreight: '算运费',
      voiceBtn: '听高棉语引导',
      guideBtn: '1分钟教学',
      qToday: '今日 3 条',
      qContinue: '接着上次',
      qByDate: '按天分包',
      qPosted: '已发记录',
      shuffleBtn: '换一批',
      searchPlaceholder: '搜编号（如 A02、L80）或关键词...',
      hidePosted: '隐藏已发',
      kmOnly: '仅看高棉语图',
      shareLink: '分享直链',
      resetPosted: '清空已发',
      primaryAction: '一键存图 + 复制配文',
      primaryDone: '✓ 已发（再拿一次）',
      copyOnly: '只复制配文',
      previewBtn: '看大图',
      undoPosted: '恢复未发',
      badgeNew: 'NEW',
      badgeDone: '✓ 已发',
      todaySlot: '今日',
      retryImage: '重新加载图片',
      listenSteps: '点这里听高棉语 3 步发帖语音',
      copiedCaption: '已自动复制的配文：',
      nativeShare: '系统分享到 FB/TG',
      gotIt: '知道了',
      guideTitle: '1 分钟零门槛发帖教学',
      vToday: '听：今天怎么发这 3 张',
      vContinue: '听：怎么接着上次继续发',
      vByDate: '听：怎么按日期找今天新图',
      vSteps: '听：存图后 3 步发到 Facebook',
      guideNote: '点任意卡片上的绿色大按钮，自动保存图片并复制高棉语配文，同时把已发素材藏起来，完全不用记编号。',
      stepTitle: '搞定！按这 3 步发到 Facebook',
      steps: [
        '1. 图片已开始保存，高棉语配文已自动复制',
        '2. 打开你的 Facebook Page 点发帖',
        '3. 选刚才存的图片，长按「粘贴」配文即可发布'
      ],
      progress: (n) => `今日已发 ${n} / 3 条`,
      continueQuick: (code) => `接上次 ${code}`,
      ctxToday: (total) => `已为你挑出今日 3 条未发素材（当前队列剩余 ${total} 条未发，不满意可点「换一批」）`,
      ctxContinue: (code, total) => code
        ? `按固定顺序排队，新图加在队尾不打乱 — 上次发到 ${code}（剩余 ${total} 条）`
        : `按固定顺序排队（A01 → U76），新图不会顶乱顺序（剩余 ${total} 条）`,
      ctxByDate: (d, n) => `${d} 上架批次 — 共 ${n} 条素材`,
      ctxPosted: (n) => `本地已发记录（共 ${n} 条），可随时恢复为未发`,
      loadMore: (rem) => `加载更多（还剩 ${rem} 条）`,
      emptyDone: '当前筛选下没有更多未发素材啦',
      emptyReset: '显示全部素材',
      copiedToast: '配文已复制到剪贴板！',
      linkToast: '已复制带当前筛选的直链！',
      groups: {
        all: '全部',
        L: '本土件',
        S: '网购',
        E: '快递',
        P: '商品图',
        video: '视频'
      }
    }
  };

  const HOT_CHIPS = [
    { km: 'កញ្ចប់', zh: '套餐/本土', match: ['套餐', 'package', 'l', 'កញ្ចប់'] },
    { km: 'COD', zh: 'COD 代收', match: ['cod', '货到付款'] },
    { km: 'ថ្លៃដឹក', zh: '运费/价格', match: ['运费', '价格', '价目', 'price', 'rate', 'ថ្លៃដឹក'] },
    { km: 'ប្រូម៉ូសិន', zh: '促销活动', match: ['促销', '优惠', '活动', 'promo', 'deal', 'ប្រូម៉ូសិន'] },
    { km: 'រើសភ្នាក់ងារ', zh: '省代招商', match: ['招商', '代理', '招募', 'agency', 'ភ្នាក់ងារ'] }
  ];

  // Load persisted state
  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        lang: raw.lang === 'zh' ? 'zh' : 'km',
        nav: raw.nav === 'community' ? 'community' : 'media',
        queue: ['today', 'continue', 'byDate', 'posted'].includes(raw.queue) ? raw.queue : 'today',
        group: raw.group || 'all',
        hidePosted: raw.hidePosted !== false,
        kmOnly: raw.kmOnly !== false,
        postedIds: Array.isArray(raw.postedIds) ? raw.postedIds : [],
        todayDate: raw.todayDate || '',
        todayCount: Number(raw.todayCount) || 0,
        lastCode: raw.lastCode || '',
        shuffleSeed: Number(raw.shuffleSeed) || 0,
        deviceSeed: Number(raw.deviceSeed) || Math.floor(Math.random() * 997)
      };
    } catch {
      return {
        lang: 'km', nav: 'media', queue: 'today', group: 'all',
        hidePosted: true, kmOnly: true, postedIds: [], todayDate: '',
        todayCount: 0, lastCode: '', shuffleSeed: 0, deviceSeed: Math.floor(Math.random() * 997)
      };
    }
  }

  const state = loadState();
  const todayStr = new Date().toISOString().slice(0, 10);
  if (state.todayDate !== todayStr) {
    state.todayDate = todayStr;
    state.todayCount = 0;
  }

  // Apply URL params if present
  const params = new URLSearchParams(location.search);
  if (params.get('lang') === 'zh' || params.get('lang') === 'km') state.lang = params.get('lang');
  if (params.get('group')) state.group = params.get('group');
  if (['today', 'continue', 'byDate', 'posted'].includes(params.get('queue'))) state.queue = params.get('queue');

  let searchQuery = '';
  let activeHotIdx = -1;
  let selectedDate = '';
  let pageLimit = 24;
  let activeAudio = null;
  let currentStepItem = null;
  let currentPreviewItem = null;

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  // Raw catalog from ../data.js
  const rawMedia = (typeof catalog !== 'undefined' && Array.isArray(catalog.media)) ? catalog.media : [];
  const allItems = rawMedia
    .filter(item => !item.deleted && item.url)
    .map((item, idx) => {
      const id = item.code || item.file || ('ITEM-' + idx);
      const dateStr = (item.publishedAt || '').slice(0, 10) || '2026-11-01';
      return Object.assign({}, item, { _id: id, _date: dateStr, _idx: idx });
    });

  // Sort dates descending for date buckets
  const dateCountMap = new Map();
  for (const item of allItems) {
    if (item.category === 'Agency Profile') continue;
    dateCountMap.set(item._date, (dateCountMap.get(item._date) || 0) + 1);
  }
  const sortedDates = [...dateCountMap.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  selectedDate = sortedDates.length ? sortedDates[0][0] : todayStr;

  // Audio player helper
  function playVoice(key) {
    const src = AUDIO_FILES[key];
    if (!src) return;
    try {
      if (activeAudio) { activeAudio.pause(); activeAudio = null; }
      activeAudio = new Audio(src);
      activeAudio.play().catch(() => {});
    } catch {}
  }

  // Toast
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  // Match caption from real captionLibrary
  function getCaptionForItem(item) {
    const lib = (typeof captionLibrary !== 'undefined' && Array.isArray(captionLibrary)) ? captionLibrary : [];
    let chosen = null;
    if (item.group === 'L') chosen = lib.find(c => c.code === 'CAP01' || c.code === 'CAP02');
    else if (item.group === 'S') chosen = lib.find(c => c.code === 'CAP09' || c.code === 'CAP10');
    else if (item.group === 'E') chosen = lib.find(c => c.code === 'CAP03' || c.code === 'CAP01');
    else chosen = lib.find(c => c.code === 'CAP11') || lib[0];

    const title = item.km || item.zh || item.en || item.name || '';
    if (chosen && chosen.text) {
      return (title ? `${title}\n\n` : '') + chosen.text.trim();
    }
    return `${title}\n\n📦 LODA Express 25 ខេត្តក្រុង · ទំនាក់ទំនងផ្ញើឥវ៉ាន់ឥឡូវនេះ!`;
  }

  function mediaUrl(rel) {
    if (!rel) return '';
    if (/^https?:\/\//.test(rel)) return rel;
    return '../' + rel.replace(/^\/+/, '');
  }

  function isRecentDays(dateStr, maxDays) {
    const t = Date.parse(dateStr);
    if (!t) return false;
    const diff = (Date.now() - t) / 86400000;
    return diff >= -1 && diff <= maxDays;
  }

  function groupLabel(item) {
    const t = I18N[state.lang].groups;
    if (item.video) return t.video;
    return t[item.group] || item.category || '';
  }

  function getFilteredPool() {
    const postedSet = new Set(state.postedIds);
    const q = searchQuery.trim().toLowerCase();
    const hot = activeHotIdx >= 0 ? HOT_CHIPS[activeHotIdx] : null;

    return allItems.filter(item => {
      if (state.nav === 'community') {
        if (item.category !== 'Agency Profile') return false;
      } else {
        if (item.category === 'Agency Profile') return false;
      }

      if (state.queue === 'posted') {
        if (!postedSet.has(item._id)) return false;
      } else if (state.hidePosted && postedSet.has(item._id)) {
        return false;
      }

      if (state.kmOnly && state.nav !== 'community' && item.artworkLang && item.artworkLang !== 'km') {
        return false;
      }

      if (state.group === 'video') {
        if (!item.video) return false;
      } else if (state.group !== 'all') {
        if (item.group !== state.group) return false;
      }

      if (state.queue === 'byDate' && selectedDate) {
        if (item._date !== selectedDate) return false;
      }

      if (hot) {
        const hay = `${item.code || ''} ${item.group || ''} ${item.posterType || ''} ${item.km || ''} ${item.zh || ''} ${item.en || ''} ${item.name || ''}`.toLowerCase();
        if (!hot.match.some(m => hay.includes(m.toLowerCase()))) return false;
      }

      if (q) {
        const hay = `${item.code || ''} ${item.km || ''} ${item.zh || ''} ${item.en || ''} ${item.name || ''} ${item.group || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }

  function getDisplayItems() {
    const pool = getFilteredPool();
    if (state.queue === 'today') {
      // Prioritize recent items, staggered by deviceSeed + shuffleSeed
      const recent = pool.filter(i => isRecentDays(i._date, 14));
      const base = recent.length >= 3 ? recent : pool;
      if (base.length <= 3) return { items: base, totalPool: pool.length };
      const start = (state.deviceSeed + state.shuffleSeed * 3) % base.length;
      const picked = [];
      for (let i = 0; i < 3; i++) {
        picked.push(base[(start + i) % base.length]);
      }
      return { items: picked, totalPool: pool.length };
    }

    if (state.queue === 'continue') {
      // Oldest-first stable code order so new uploads append to the tail and never shift position!
      const sorted = [...pool].sort((a, b) => {
        const dc = a._date.localeCompare(b._date);
        if (dc !== 0) return dc;
        return (a.code || a._id).localeCompare(b.code || b._id);
      });
      return { items: sorted, totalPool: sorted.length };
    }

    // byDate or posted: newest first
    const sorted = [...pool].sort((a, b) => b._date.localeCompare(a._date) || (b.code || '').localeCompare(a.code || ''));
    return { items: sorted, totalPool: sorted.length };
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch {}
    ta.remove();
    return true;
  }

  function triggerDownload(item) {
    const a = document.createElement('a');
    a.href = mediaUrl(item.url);
    a.download = item.file || (item._id + (item.video ? '.mp4' : '.jpg'));
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function handleOneTapPost(item) {
    const caption = getCaptionForItem(item);
    await copyText(caption);
    triggerDownload(item);

    if (!state.postedIds.includes(item._id)) {
      state.postedIds.push(item._id);
      state.todayCount += 1;
    }
    state.lastCode = item.code || item._id;
    saveState();

    currentStepItem = { item, caption };
    const t = I18N[state.lang];
    document.getElementById('stepTitle').textContent = t.stepTitle;
    const ul = document.getElementById('stepList');
    ul.innerHTML = '';
    for (const s of t.steps) {
      const li = document.createElement('li');
      li.textContent = s;
      ul.appendChild(li);
    }
    document.getElementById('stepCaptionText').textContent = caption;
    document.getElementById('stepShareBtn').hidden = !navigator.share;
    document.getElementById('stepDialog').showModal();
    render();
  }

  function openPreview(item) {
    currentPreviewItem = item;
    document.getElementById('previewCode').textContent = item.code || item._id;
    document.getElementById('previewDate').textContent = item._date;
    const wrap = document.getElementById('previewMediaWrap');
    wrap.innerHTML = '';
    if (item.video) {
      const v = document.createElement('video');
      v.src = mediaUrl(item.url);
      if (item.poster) v.poster = mediaUrl(item.poster);
      v.controls = true;
      v.playsInline = true;
      wrap.appendChild(v);
    } else {
      const img = document.createElement('img');
      img.src = mediaUrl(item.url);
      img.alt = item.name || item._id;
      wrap.appendChild(img);
    }
    document.getElementById('previewTitle').textContent =
      state.lang === 'km' ? (item.km || item.zh || item.en || item.name) : (item.zh || item.km || item.en || item.name);
    document.getElementById('previewCaption').value = getCaptionForItem(item);
    document.getElementById('previewDialog').showModal();
  }

  function applyStaticI18n() {
    document.documentElement.lang = state.lang;
    const t = I18N[state.lang];
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (t[key]) el.textContent = t[key];
    });
    document.getElementById('searchInput').placeholder = t.searchPlaceholder;
    document.getElementById('langToggle').textContent = state.lang === 'km' ? 'ខ្មែរ → 中文' : '中文 → ខ្មែរ';
  }

  function renderChips() {
    const t = I18N[state.lang];
    const hotEl = document.getElementById('hotChips');
    hotEl.innerHTML = '';
    HOT_CHIPS.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip hot' + (activeHotIdx === idx ? ' active' : '');
      btn.textContent = state.lang === 'km' ? c.km : `${c.zh} (${c.km})`;
      btn.addEventListener('click', () => {
        activeHotIdx = activeHotIdx === idx ? -1 : idx;
        pageLimit = 24;
        render();
      });
      hotEl.appendChild(btn);
    });

    const grpEl = document.getElementById('groupChips');
    grpEl.innerHTML = '';
    ['all', 'L', 'S', 'E', 'P', 'video'].forEach(g => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (state.group === g ? ' active' : '');
      btn.textContent = t.groups[g];
      btn.addEventListener('click', () => {
        state.group = g;
        pageLimit = 24;
        saveState();
        render();
      });
      grpEl.appendChild(btn);
    });

    const bucketsEl = document.getElementById('dateBuckets');
    bucketsEl.hidden = state.queue !== 'byDate';
    if (state.queue === 'byDate') {
      bucketsEl.innerHTML = '';
      sortedDates.slice(0, 14).forEach(([d, count]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'date-chip' + (selectedDate === d ? ' active' : '');
        btn.textContent = `${d.slice(5)} (${count})`;
        btn.addEventListener('click', () => {
          selectedDate = d;
          pageLimit = 24;
          render();
        });
        bucketsEl.appendChild(btn);
      });
    }
  }

  function render() {
    applyStaticI18n();
    renderChips();

    const t = I18N[state.lang];
    const pct = Math.min(100, Math.round((state.todayCount / 3) * 100));
    document.getElementById('progressText').textContent = t.progress(state.todayCount);
    document.getElementById('progressFill').style.width = pct + '%';
    document.getElementById('postedCountBadge').textContent = String(state.postedIds.length);

    const contBtn = document.getElementById('continueQuickBtn');
    if (state.lastCode) {
      contBtn.hidden = false;
      document.getElementById('continueQuickText').textContent = t.continueQuick(state.lastCode);
    } else {
      contBtn.hidden = true;
    }

    document.querySelectorAll('.queue-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.queue === state.queue);
    });
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.nav === state.nav);
    });

    document.getElementById('shuffleBtn').hidden = state.queue !== 'today';
    document.getElementById('resetPostedBtn').hidden = state.queue !== 'posted' || state.postedIds.length === 0;
    document.getElementById('hidePostedToggle').checked = state.hidePosted;
    document.getElementById('kmOnlyToggle').checked = state.kmOnly;
    document.getElementById('clearSearch').hidden = !searchQuery;

    const { items, totalPool } = getDisplayItems();
    const grid = document.getElementById('cardGrid');
    grid.className = 'card-grid' + (state.queue === 'today' ? ' today-mode' : '');
    grid.innerHTML = '';

    // Context message
    const ctx = document.getElementById('contextMsg');
    if (state.queue === 'today') ctx.textContent = t.ctxToday(totalPool);
    else if (state.queue === 'continue') ctx.textContent = t.ctxContinue(state.lastCode, totalPool);
    else if (state.queue === 'byDate') ctx.textContent = t.ctxByDate(selectedDate, totalPool);
    else ctx.textContent = t.ctxPosted(totalPool);

    const empty = document.getElementById('emptyState');
    const loadWrap = document.getElementById('loadMoreWrap');

    if (items.length === 0) {
      empty.hidden = false;
      loadWrap.hidden = true;
      document.getElementById('emptyText').textContent = t.emptyDone;
      document.getElementById('emptyActionBtn').textContent = t.emptyReset;
      return;
    }
    empty.hidden = true;

    const visible = state.queue === 'today' ? items : items.slice(0, pageLimit);
    const postedSet = new Set(state.postedIds);

    visible.forEach((item, idx) => {
      const isPosted = postedSet.has(item._id);
      const card = document.createElement('article');
      card.className = 'media-card' + (isPosted ? ' is-posted' : '');

      const thumbWrap = document.createElement('div');
      thumbWrap.className = 'card-thumb-wrap';
      thumbWrap.addEventListener('click', () => openPreview(item));

      const img = document.createElement('img');
      img.className = 'card-thumb';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = item.name || item._id;
      const thumbSrc = mediaUrl(item.thumbnail || item.poster || item.url);
      img.src = thumbSrc;
      img.addEventListener('error', () => {
        if (img.dataset.retried !== '1' && item.url && thumbSrc !== mediaUrl(item.url) && !item.video) {
          img.dataset.retried = '1';
          img.src = mediaUrl(item.url);
          return;
        }
        img.style.display = 'none';
        const fb = document.createElement('div');
        fb.className = 'img-fallback';
        fb.innerHTML = `<span>🖼️ ${item.code || ''}</span>`;
        const rb = document.createElement('button');
        rb.type = 'button';
        rb.className = 'btn-retry-img';
        rb.textContent = t.retryImage;
        rb.addEventListener('click', (e) => {
          e.stopPropagation();
          fb.remove();
          img.style.display = 'block';
          img.src = thumbSrc + (thumbSrc.includes('?') ? '&' : '?') + 'r=' + Date.now();
        });
        fb.appendChild(rb);
        thumbWrap.appendChild(fb);
      });
      thumbWrap.appendChild(img);

      if (item.video) {
        const play = document.createElement('div');
        play.className = 'video-play-ico';
        play.textContent = '▶';
        thumbWrap.appendChild(play);
      }

      // Top-left badge (strictly max 2 info badges: slot/new + biz)
      const tl = document.createElement('div');
      tl.className = 'badge-tl';
      if (state.queue === 'today') {
        const s = document.createElement('span');
        s.className = 'badge-slot';
        s.textContent = `${t.todaySlot} #${idx + 1}`;
        tl.appendChild(s);
      } else if (isRecentDays(item._date, 3)) {
        const n = document.createElement('span');
        n.className = 'badge-new';
        n.textContent = t.badgeNew;
        tl.appendChild(n);
      } else {
        const d = document.createElement('span');
        d.className = 'badge-date';
        d.textContent = item._date.slice(5);
        tl.appendChild(d);
      }
      thumbWrap.appendChild(tl);

      if (isPosted) {
        const tr = document.createElement('div');
        tr.className = 'badge-tr';
        tr.innerHTML = `<span class="badge-done">${t.badgeDone}</span>`;
        thumbWrap.appendChild(tr);
      }

      const bl = document.createElement('div');
      bl.className = 'badge-bl';
      bl.innerHTML = `<span class="tag-biz">${groupLabel(item)}</span><span class="tag-code">${item.code || ''}</span>`;
      thumbWrap.appendChild(bl);

      const body = document.createElement('div');
      body.className = 'card-body';

      const title = document.createElement('div');
      title.className = 'card-title';
      title.textContent = state.lang === 'km'
        ? (item.km || item.zh || item.en || item.name)
        : (item.zh || item.km || item.en || item.name);
      body.appendChild(title);

      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'btn-post-main' + (isPosted ? ' done' : '');
      mainBtn.textContent = isPosted ? t.primaryDone : t.primaryAction;
      mainBtn.addEventListener('click', () => handleOneTapPost(item));
      body.appendChild(mainBtn);

      const sub = document.createElement('div');
      sub.className = 'card-sub-actions';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn-sub';
      copyBtn.textContent = t.copyOnly;
      copyBtn.addEventListener('click', async () => {
        await copyText(getCaptionForItem(item));
        showToast(t.copiedToast);
      });
      sub.appendChild(copyBtn);

      if (state.queue === 'posted') {
        const undoBtn = document.createElement('button');
        undoBtn.type = 'button';
        undoBtn.className = 'btn-sub';
        undoBtn.textContent = t.undoPosted;
        undoBtn.addEventListener('click', () => {
          state.postedIds = state.postedIds.filter(id => id !== item._id);
          saveState();
          render();
        });
        sub.appendChild(undoBtn);
      } else {
        const viewBtn = document.createElement('button');
        viewBtn.type = 'button';
        viewBtn.className = 'btn-sub';
        viewBtn.textContent = t.previewBtn;
        viewBtn.addEventListener('click', () => openPreview(item));
        sub.appendChild(viewBtn);
      }

      body.appendChild(sub);
      card.appendChild(thumbWrap);
      card.appendChild(body);
      grid.appendChild(card);
    });

    const remaining = items.length - visible.length;
    if (remaining > 0) {
      loadWrap.hidden = false;
      document.getElementById('loadMoreBtn').textContent = t.loadMore(remaining);
    } else {
      loadWrap.hidden = true;
    }
  }

  // Event bindings
  document.getElementById('langToggle').addEventListener('click', () => {
    state.lang = state.lang === 'km' ? 'zh' : 'km';
    saveState();
    render();
  });

  document.getElementById('voiceBtn').addEventListener('click', () => {
    if (state.queue === 'continue') playVoice('continue');
    else if (state.queue === 'byDate') playVoice('byDate');
    else playVoice('today');
    showToast(state.lang === 'km' ? '🔊 កំពុងចាក់សំឡេងណែនាំ...' : '🔊 正在播放高棉语语音引导...');
  });

  document.querySelectorAll('.queue-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      state.queue = btn.dataset.queue;
      pageLimit = 24;
      saveState();
      render();
    });
  });

  document.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.nav = btn.dataset.nav;
      pageLimit = 24;
      saveState();
      render();
    });
  });

  document.getElementById('continueQuickBtn').addEventListener('click', () => {
    state.queue = 'continue';
    pageLimit = 24;
    saveState();
    render();
  });

  document.getElementById('shuffleBtn').addEventListener('click', () => {
    state.shuffleSeed += 1;
    saveState();
    render();
  });

  document.getElementById('searchInput').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    if (searchQuery && state.queue === 'today') state.queue = 'continue';
    pageLimit = 24;
    render();
  });

  document.getElementById('clearSearch').addEventListener('click', () => {
    searchQuery = '';
    document.getElementById('searchInput').value = '';
    render();
  });

  document.getElementById('hidePostedToggle').addEventListener('change', (e) => {
    state.hidePosted = e.target.checked;
    saveState();
    render();
  });

  document.getElementById('kmOnlyToggle').addEventListener('change', (e) => {
    state.kmOnly = e.target.checked;
    saveState();
    render();
  });

  document.getElementById('loadMoreBtn').addEventListener('click', () => {
    pageLimit += 24;
    render();
  });

  document.getElementById('emptyActionBtn').addEventListener('click', () => {
    searchQuery = '';
    activeHotIdx = -1;
    state.group = 'all';
    state.hidePosted = false;
    document.getElementById('searchInput').value = '';
    saveState();
    render();
  });

  document.getElementById('resetPostedBtn').addEventListener('click', () => {
    state.postedIds = [];
    state.todayCount = 0;
    state.lastCode = '';
    saveState();
    render();
  });

  document.getElementById('shareLinkBtn').addEventListener('click', async () => {
    const u = new URL(location.href);
    u.searchParams.set('lang', state.lang);
    u.searchParams.set('queue', state.queue);
    if (state.group !== 'all') u.searchParams.set('group', state.group);
    else u.searchParams.delete('group');
    await copyText(u.toString());
    showToast(I18N[state.lang].linkToast);
  });

  document.getElementById('guideOpenBtn').addEventListener('click', () => {
    document.getElementById('guideDialog').showModal();
  });

  document.getElementById('stepVoiceBtn').addEventListener('click', () => playVoice('steps'));

  document.getElementById('stepShareBtn').addEventListener('click', async () => {
    if (!currentStepItem || !navigator.share) return;
    try {
      await navigator.share({
        title: currentStepItem.item.name || 'LODA',
        text: currentStepItem.caption,
        url: new URL(mediaUrl(currentStepItem.item.url), location.href).toString()
      });
    } catch {}
  });

  document.getElementById('previewCopyOnly').addEventListener('click', async () => {
    if (!currentPreviewItem) return;
    await copyText(document.getElementById('previewCaption').value);
    showToast(I18N[state.lang].copiedToast);
  });

  document.getElementById('previewPrimaryAct').addEventListener('click', () => {
    if (!currentPreviewItem) return;
    document.getElementById('previewDialog').close();
    handleOneTapPost(currentPreviewItem);
  });

  document.querySelectorAll('.voice-card').forEach(btn => {
    btn.addEventListener('click', () => playVoice(btn.dataset.audio));
  });

  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => {
      const dlg = document.getElementById(btn.dataset.close);
      if (dlg) dlg.close();
    });
  });

  render();
})();
