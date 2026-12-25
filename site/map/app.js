(function () {
  'use strict';

  const I18N = {
    zh: {
      appTitle: 'LODA 网点查询',
      home: '返回首页',
      clearSearch: '清空搜索',
      selectedBranch: '已选网点',
      zoomIn: '放大',
      zoomOut: '缩小',
      loading: '正在加载网点数据…',
      waitData: '暂时无法加载网点，请稍后刷新重试。',
      locate: '离我最近',
      pickPoint: '地图选点',
      pickHint: '请在地图上点击任意位置，按该点计算最近门店',
      cancel: '取消',
      tabMap: '地图',
      tabList: '门店列表',
      search: '搜索网点',
      searchPlaceholder: '搜索网点名称、编码、业务员或电话',
      allProvinces: '全部省份',
      branchCount: (n, total) => (n === total ? `共 ${n} 个站点` : `显示 ${n} / ${total} 个站点`),
      subSummary: (n, provCount) => `${n} 个网点 · ${provCount} 个省市`,
      refActive: '已按距离排序',
      nearby: '附近站点',
      clearRef: '清除定位',
      noResults: '没有匹配的门店，请尝试调整省份或搜索关键词。',
      noCoord: '暂无坐标',
      detailBtn: '详情',
      navBtn: '导航',
      openGmap: '打开 Google 地图',
      copyCoord: '复制经纬度',
      copied: '已复制经纬度',
      copyFail: '复制失败，请手动复制',
      zoomTip: '点击查看大图',
      noPhotoText: '暂无门店照片',
      locateFail: '无法获取当前位置，可使用「地图选点」计算距离',
      labels: {
        contact: '联系方式',
        salesman: '业务员代码',
        mapLink: '地图链接',
        coords: '经纬度',
        postal: '邮政编码',
        openLink: '点击打开地图'
      }
    },
    km: {
      appTitle: 'ស្វែងរកសាខា LODA',
      home: 'ត្រឡប់ទៅទំព័រដើម',
      clearSearch: 'សម្អាតការស្វែងរក',
      selectedBranch: 'សាខាដែលបានជ្រើសរើស',
      zoomIn: 'ពង្រីក',
      zoomOut: 'បង្រួម',
      loading: 'កំពុងផ្ទុកទិន្នន័យសាខា…',
      waitData: 'មិនអាចផ្ទុកទិន្នន័យសាខាបានទេ។ សូមផ្ទុកទំព័រឡើងវិញនៅពេលក្រោយ។',
      locate: 'ជិតខ្ញុំបំផុត',
      pickPoint: 'ជ្រើសលើផែនទី',
      pickHint: 'សូមចុចលើទីតាំងណាមួយលើផែនទី ដើម្បីគណនាសាខាជិតបំផុត',
      cancel: 'បោះបង់',
      tabMap: 'ផែនទី',
      tabList: 'បញ្ជីសាខា',
      search: 'ស្វែងរកសាខា',
      searchPlaceholder: 'ឈ្មោះ កូដ ភ្នាក់ងារ ឬទូរស័ព្ទ…',
      allProvinces: 'ខេត្ត/ក្រុងទាំងអស់',
      branchCount: (n, total) => (n === total ? `សរុប ${n} សាខា` : `បង្ហាញ ${n} / ${total} សាខា`),
      subSummary: (n, provCount) => `${n} សាខា · ${provCount} ខេត្ត/រាជធានី`,
      refActive: 'តម្រៀបតាមចម្ងាយ',
      nearby: 'សាខាជិតៗ',
      clearRef: 'លុបទីតាំង',
      noResults: 'រកមិនឃើញសាខាដែលត្រូវគ្នាទេ។',
      noCoord: 'គ្មានកូអរដោនេ',
      detailBtn: 'ព័ត៌មាន',
      navBtn: 'នាំផ្លូវ',
      openGmap: 'បើកក្នុង Google Maps',
      copyCoord: 'ចម្លងកូអរដោនេ',
      copied: 'បានចម្លងកូអរដោនេ',
      copyFail: 'មិនអាចចម្លងបានទេ',
      zoomTip: 'ចុចដើម្បីមើលរូបធំ',
      noPhotoText: 'មិនទាន់មានរូបភាពមុខសាខា',
      locateFail: 'មិនអាចទាញទីតាំងបានទេ សូមប្រើ «ជ្រើសលើផែនទី»',
      labels: {
        contact: 'ទំនាក់ទំនង',
        salesman: 'ផ្នែកអ្នកលក់',
        mapLink: 'តំណភ្ជាប់ផែនទី',
        coords: 'រយៈទទឹង / រយៈបណ្តោយ',
        postal: 'លេខកូដប្រៃសណីយ៍',
        openLink: 'បើកតំណភ្ជាប់ផែនទី'
      }
    },
    en: {
      appTitle: 'LODA Branch finder',
      home: 'Back to home',
      clearSearch: 'Clear search',
      selectedBranch: 'Selected branch',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      loading: 'Loading branches…',
      waitData: 'Could not load branches. Please refresh the page later.',
      locate: 'Nearest',
      pickPoint: 'Pick Point',
      pickHint: 'Click anywhere on the map to find the nearest branches',
      cancel: 'Cancel',
      tabMap: 'Map',
      tabList: 'Branches',
      search: 'Search branches',
      searchPlaceholder: 'Name, code, agent or phone…',
      allProvinces: 'All Provinces',
      branchCount: (n, total) => (n === total ? `${n} branches` : `${n} of ${total} branches`),
      subSummary: (n, provCount) => `${n} branches · ${provCount} provinces`,
      refActive: 'Sorted by distance',
      nearby: 'Nearby',
      clearRef: 'Clear pin',
      noResults: 'No matching branches found.',
      noCoord: 'No coordinates',
      detailBtn: 'Details',
      navBtn: 'Navigate',
      openGmap: 'Open in Google Maps',
      copyCoord: 'Copy Coordinates',
      copied: 'Coordinates copied',
      copyFail: 'Copy failed',
      zoomTip: 'Click to enlarge',
      noPhotoText: 'Storefront photo pending',
      locateFail: 'Location unavailable. Try "Pick Point" on map.',
      labels: {
        contact: 'Contact',
        salesman: 'Salesperson',
        mapLink: 'Map Link',
        coords: 'Coordinates',
        postal: 'Postal Code',
        openLink: 'Open Google Maps'
      }
    }
  };

  const state = {
    lang: LodaUI.lang,
    loading: true,
    branches: [],
    filtered: [],
    selectedProvinces: new Set(), // empty = all
    search: '',
    selectedId: null,
    detailId: null,
    refPoint: null, // { lat, lon }
    pickMode: false,
    mobileView: 'map',
    map: null,
    clusterGroup: null,
    markersById: new Map(),
    refMarker: null,
    nearLayer: null,
    nearList: []
  };
  const NEAR_COUNT = 15;

  // DOM refs
  const el = {
    brandTitle: document.getElementById('brandTitle'),
    brandSub: document.getElementById('brandSub'),
    btnLocate: document.getElementById('btnLocate'),
    lblLocate: document.getElementById('lblLocate'),
    btnPickPoint: document.getElementById('btnPickPoint'),
    lblPickPoint: document.getElementById('lblPickPoint'),
    pickBanner: document.getElementById('pickBanner'),
    lblPickHint: document.getElementById('lblPickHint'),
    btnCancelPick: document.getElementById('btnCancelPick'),
    provinceChips: document.getElementById('provinceChips'),
    tabMap: document.getElementById('tabMap'),
    tabList: document.getElementById('tabList'),
    lblTabMap: document.getElementById('lblTabMap'),
    lblTabList: document.getElementById('lblTabList'),
    sidebar: document.getElementById('sidebar'),
    mapPane: document.getElementById('mapPane'),
    branchSearch: document.getElementById('branchSearch'),
    btnSearch: document.getElementById('btnSearch'),
    mapSearchStatus: document.getElementById('mapSearchStatus'),
    searchInput: document.getElementById('searchInput'),
    btnClearSearch: document.getElementById('btnClearSearch'),
    listMeta: document.getElementById('listMeta'),
    resultCount: document.getElementById('resultCount'),
    refStatus: document.getElementById('refStatus'),
    branchList: document.getElementById('branchList'),
    miniBar: document.getElementById('miniBar'),
    miniBarClickable: document.getElementById('miniBarClickable'),
    miniAvatarWrap: document.getElementById('miniAvatarWrap'),
    miniTitle: document.getElementById('miniTitle'),
    miniSub: document.getElementById('miniSub'),
    btnMiniDetail: document.getElementById('btnMiniDetail'),
    btnMiniNav: document.getElementById('btnMiniNav'),
    btnCloseMini: document.getElementById('btnCloseMini'),
    detailModal: document.getElementById('detailModal'),
    btnCloseModal: document.getElementById('btnCloseModal'),
    detailPhotoBox: document.getElementById('detailPhotoBox'),
    detailProvinceBadge: document.getElementById('detailProvinceBadge'),
    detailTitle: document.getElementById('detailTitle'),
    detailFields: document.getElementById('detailFields'),
    detailNavBtn: document.getElementById('detailNavBtn'),
    detailCopyCoordBtn: document.getElementById('detailCopyCoordBtn'),
    lightbox: document.getElementById('lightbox'),
    lightboxImg: document.getElementById('lightboxImg'),
    lightboxCaption: document.getElementById('lightboxCaption'),
    btnCloseLightbox: document.getElementById('btnCloseLightbox'),
    toast: document.getElementById('toast'),
    nearStrip: document.getElementById('nearStrip')
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.toast.classList.add('hidden'), 2200);
  }

  function getBranchId(b, idx) {
    return b.id ? String(b.id) : `${b.code || 'branch'}_${idx}`;
  }

  function hasValidCoord(b) {
    return Number.isFinite(b.lat) && Number.isFinite(b.lon) && !(b.lat === 0 && b.lon === 0);
  }

  function hasUsablePhoto(b) {
    if (!b.image) return false;
    if (b.photo_status && b.photo_status !== 'ok') return false;
    return true;
  }

  // Title rule:
  // km & en => Khmer name + "-" + code (fallback to Chinese name)
  // zh      => Chinese name + "-" + code (fallback to Khmer name)
  function getBranchTitle(b, lang = state.lang) {
    const code = (b.code || '').trim();
    const kmName = (b.name_km || '').trim();
    const zhName = (b.name_zh || '').trim();
    let base = '';
    if (lang === 'zh') {
      base = zhName || kmName || code;
    } else {
      base = kmName || zhName || code;
    }
    if (code && base && base !== code) {
      return `${base}-${code}`;
    }
    return base || code || '-';
  }

  function getProvinceKey(b) {
    return (b.province_zh || b.province_en || b.province_km || '其他').trim();
  }

  function getProvinceLabel(b, lang = state.lang) {
    if (lang === 'km') return (b.province_km || b.province_zh || b.province_en || '').trim();
    if (lang === 'en') return (b.province_en || b.province_km || b.province_zh || '').trim();
    return (b.province_zh || b.province_en || b.province_km || '').trim();
  }

  function getMapsUrl(b) {
    if (/^https:\/\//i.test(b.maps_url)) return b.maps_url.trim();
    if (hasValidCoord(b)) {
      return `https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lon}`;
    }
    return '';
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatDistance(km) {
    if (!Number.isFinite(km)) return '';
    if (km < 1) return `${Math.round(km * 1000)} m`;
    return `${km.toFixed(km < 10 ? 2 : 1)} km`;
  }

  const avatarVersions = new Map((catalog.media || [])
    .filter(item => item.category === 'Agency Profile' && item.assetVersion)
    .map(item => ['../' + item.url, item.assetVersion]));
  function getAvatarSrc(b) {
    const src = (b.avatar || '').trim();
    const version = avatarVersions.get(src);
    if (src) return version ? src + '?v=' + encodeURIComponent(version) : src;
    return './assets/loda-logo.png';
  }

  function renderAvatarHtml(b, sizeClass = '') {
    const label = escapeHtml(getBranchTitle(b));
    const src = escapeHtml(getAvatarSrc(b));
    const isDefault = !b.avatar || !b.avatar.trim();
    const extraStyle = isDefault ? ' style="object-fit:contain;background:#ffffff;padding:4px"' : '';
    return `<img src="${src}" alt="${label}" loading="lazy"${extraStyle} onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'avatar-placeholder',textContent:'L'}))" />`;
  }

  function initMap() {
    if(!window.L){setMobileView("list"); return;}
    state.map = L.map('map', {
      center: [12.15, 104.92], // Cambodia center
      zoom: 7,
      zoomControl: true
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(state.map);
    state.map.attributionControl.addAttribution('<span class="puloda-copy">&copy; Copyright by Puloda</span>');

    if (typeof L.markerClusterGroup === 'function') {
      state.clusterGroup = L.markerClusterGroup({
        maxClusterRadius: 42,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        disableClusteringAtZoom: 15,
        iconCreateFunction: () =>
          L.divIcon({
            html: '<div class="loda-cluster-dot"></div>',
            className: 'loda-cluster-icon',
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          })
      });
    } else {
      state.clusterGroup = L.layerGroup();
    }
    state.map.addLayer(state.clusterGroup);
    state.nearLayer = L.layerGroup().addTo(state.map);

    state.map.on('click', (e) => {
      if (!state.pickMode) return;
      setReferencePoint(e.latlng.lat, e.latlng.lng);
      setPickMode(false);
    });
  }

  function createPinIcon(branch, isActive) {
    const cls = [
      'pin-dot',
      hasUsablePhoto(branch) ? 'has-photo' : 'no-photo',
      isActive ? 'active-pin' : ''
    ]
      .filter(Boolean)
      .join(' ');
    const title = escapeHtml(getBranchTitle(branch));
    const labelHtml = isActive ? `<div class="pin-label">${title}</div>` : '';
    return L.divIcon({
      className: 'custom-pin',
      html: `<div style="position:relative">${labelHtml}<div class="${cls}"></div></div>`,
      iconSize: isActive ? [34, 34] : [26, 26],
      iconAnchor: isActive ? [17, 34] : [13, 26]
    });
  }

  function normalizeBranches(raw) {
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.branches) ? raw.branches : [];
    return list.map((item, idx) => {
      const lat = item.lat !== undefined && item.lat !== null && item.lat !== '' ? Number(item.lat) : NaN;
      const lonRaw = item.lon !== undefined ? item.lon : item.lng;
      const lon = lonRaw !== undefined && lonRaw !== null && lonRaw !== '' ? Number(lonRaw) : NaN;
      const b = {
        ...item,
        code: String(item.code ?? '').trim(),
        name_zh: String(item.name_zh ?? '').trim(),
        name_km: String(item.name_km ?? '').trim(),
        province_zh: String(item.province_zh ?? '').trim(),
        province_km: String(item.province_km ?? '').trim(),
        province_en: String(item.province_en ?? '').trim(),
        phone: String(item.phone ?? '').trim(),
        salesman: String(item.salesman ?? item.saleman ?? '').trim(),
        postal_code: String(item.postal_code ?? '').trim(),
        maps_url: String(item.maps_url ?? '').trim(),
        avatar: String(item.avatar ?? '').trim(),
        image: String(item.image ?? '').trim(),
        photo_status: String(item.photo_status ?? (item.image ? 'ok' : 'missing')).trim(),
        lat,
        lon
      };
      b._uid = getBranchId(b, idx);
      return b;
    });
  }

  async function loadData() {
    try {
      const res = await fetch('./data/branches.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.branches = normalizeBranches(BranchData.join(data,catalog.branches));
      state.loading = false;
      refreshDirectory(data);
      renderAll();
      fitFilteredBounds();
    } catch (err) {
      state.loading = false;
      el.brandSub.textContent = I18N[state.lang].waitData;
      el.branchList.innerHTML = `<div class="empty-state">${escapeHtml(I18N[state.lang].waitData)}</div>`;
    }
  }

  function fitFilteredBounds() {
    if (!state.map || !el.mapPane.clientWidth) return;
    const coords = state.filtered.filter(hasValidCoord).map(b => [b.lat, b.lon]);
    if (coords.length) {
      state.map.fitBounds(L.latLngBounds(coords), { padding: [36, 36], maxZoom: 14, animate: false });
    }
  }

  function getProvinceGroups() {
    const map = new Map();
    for (const b of state.branches) {
      const key = getProvinceKey(b);
      if (!map.has(key)) {
        map.set(key, {
          key,
          zh: b.province_zh || key,
          km: b.province_km || key,
          en: b.province_en || key,
          count: 0
        });
      }
      map.get(key).count += 1;
    }
    const list = Array.from(map.values());
    list.sort((a, b) => {
      const isAPp = a.key.includes('金边') || a.en.toLowerCase().includes('phnom penh');
      const isBPp = b.key.includes('金边') || b.en.toLowerCase().includes('phnom penh');
      if (isAPp && !isBPp) return -1;
      if (!isAPp && isBPp) return 1;
      return b.count - a.count;
    });
    return list;
  }

  function renderProvinceChips() {
    const t = I18N[state.lang];
    const groups = getProvinceGroups();
    const isAll = state.selectedProvinces.size === 0;
    const parts = [];

    parts.push(
      `<button type="button" class="prov-chip ${isAll ? 'active' : ''}" data-prov="__ALL__">
        <span>${escapeHtml(t.allProvinces)}</span>
      </button>`
    );

    for (const g of groups) {
      const label = state.lang === 'km' ? g.km : state.lang === 'en' ? g.en : g.zh;
      const active = state.selectedProvinces.has(g.key);
      parts.push(
        `<button type="button" class="prov-chip ${active ? 'active' : ''}" data-prov="${escapeHtml(g.key)}">
          <span>${escapeHtml(label)}</span>
        </button>`
      );
    }

    el.provinceChips.innerHTML = parts.join('');
    el.provinceChips.querySelectorAll('.prov-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-prov');
        if (key === '__ALL__') {
          state.selectedProvinces.clear();
        } else {
          if (state.selectedProvinces.has(key)) {
            state.selectedProvinces.delete(key);
          } else {
            state.selectedProvinces.add(key);
          }
        }
        if(state.selectedId)closeMiniBar();
        renderProvinceChips();
        applyFilters(true);
      });
    });
  }

  function applyFilters(refitMap = false) {
    const q = state.search.trim().toLowerCase();
    let list = state.branches.filter((b) => {
      if (state.selectedProvinces.size > 0 && !state.selectedProvinces.has(getProvinceKey(b))) {
        return false;
      }
      return BranchData.matches(b, q);
    });

    if (state.refPoint) {
      list = list
        .map((b) => ({
          branch: b,
          dist: hasValidCoord(b) ? haversineKm(state.refPoint.lat, state.refPoint.lon, b.lat, b.lon) : Infinity
        }))
        .sort((a, b) => a.dist - b.dist)
        .map((x) => {
          x.branch._distKm = x.dist;
          return x.branch;
        });
    } else {
      list.forEach((b) => {
        b._distKm = undefined;
      });
    }

    state.filtered = list;
    renderBranchList();
    renderMarkers();
    updateMetaText();

    el.mapSearchStatus.textContent = state.branches.length && !list.length ? I18N[state.lang].noResults : '';
    if (refitMap) fitFilteredBounds();
  }

  function updateMetaText() {
    const t = I18N[state.lang];
    if (el.resultCount) {
      el.resultCount.textContent = '';
      el.resultCount.classList.add('hidden');
    }
    if (el.brandSub) {
      if (state.branches.length > 0) {
        el.brandSub.textContent = '';
        el.brandSub.classList.add('hidden');
      } else {
        el.brandSub.textContent = state.loading ? t.loading : t.waitData;
        el.brandSub.classList.remove('hidden');
      }
    }
    if (state.refPoint) {
      if (el.listMeta) el.listMeta.classList.remove('hidden');
      el.refStatus.classList.remove('hidden');
      el.refStatus.innerHTML = `${escapeHtml(t.refActive)} · <a href="#" id="clearRefLink" style="color:inherit;text-decoration:underline">${escapeHtml(t.clearRef)}</a>`;
      const link = document.getElementById('clearRefLink');
      if (link) {
        link.addEventListener('click', (ev) => {
          ev.preventDefault();
          clearReferencePoint();
        });
      }
    } else {
      if (el.listMeta) el.listMeta.classList.add('hidden');
      el.refStatus.classList.add('hidden');
      el.refStatus.textContent = '';
    }
  }

  function renderBranchList() {
    const t = I18N[state.lang];
    if (state.branches.length === 0) {
      el.branchList.innerHTML = `<div class="empty-state">${escapeHtml(state.loading ? t.loading : t.waitData)}</div>`;
      return;
    }
    if (state.filtered.length === 0) {
      el.branchList.innerHTML = `<div class="empty-state">${escapeHtml(t.noResults)}</div>`;
      return;
    }

    const html = state.filtered
      .map((b) => {
        const selected = state.selectedId === b._uid ? 'selected' : '';
        const title = escapeHtml(getBranchTitle(b));
        const prov = escapeHtml(getProvinceLabel(b));
        const distHtml = Number.isFinite(b._distKm) ? `<span class="card-dist">${escapeHtml(formatDistance(b._distKm))}</span>` : '';
        const coordWarn = !hasValidCoord(b) ? `<span class="tag-pill tag-warn">${escapeHtml(t.noCoord)}</span>` : '';
        const phoneHtml = b.phone ? `<span class="tag-pill">${escapeHtml(b.phone)}</span>` : '';
        const postalHtml = b.postal_code ? `<span class="tag-pill">${escapeHtml(b.postal_code)}</span>` : '';

        return `
          <div tabindex="0" role="button" class="branch-card ${selected}" data-uid="${escapeHtml(b._uid)}">
            <div class="card-avatar">${renderAvatarHtml(b)}</div>
            <div class="card-info">
              <div class="card-title-row">
                <div class="card-title" title="${title}">${title}</div>
                ${distHtml}
              </div>
              <div class="card-sub">
                <span class="tag-pill">${prov}</span>
                ${phoneHtml}
                ${postalHtml}
                ${coordWarn}
              </div>
            </div>
          </div>`;
      })
      .join('');

    el.branchList.innerHTML = html;
    el.branchList.querySelectorAll('.branch-card').forEach((card) => {
      card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click();}};
      card.addEventListener('click', () => {
        const uid = card.getAttribute('data-uid');
        const branch = state.filtered.find((x) => x._uid === uid) || state.branches.find((x) => x._uid === uid);
        if (branch) {
          selectBranchStep1(branch, true);
        }
      });
    });
  }

  function renderMarkers() {
    if(!state.clusterGroup)return;
    state.clusterGroup.clearLayers();
    state.markersById.clear();

    const markers = [];
    for (const b of state.filtered) {
      if (!hasValidCoord(b)) continue;
      const isActive = state.selectedId === b._uid;
      const marker = L.marker([b.lat, b.lon], {
        icon: createPinIcon(b, isActive),
        title: getBranchTitle(b),
        zIndexOffset: isActive ? 1000 : 0
      });

      // Two-step click on marker:
      // 1st click: select & show bottom mini bar (no popup blocking map)
      // 2nd click on already-selected marker: open full detail modal
      marker.on('click', () => {
        if (state.selectedId === b._uid) {
          openDetailModal(b);
        } else {
          selectBranchStep1(b, false);
        }
      });

      state.markersById.set(b._uid, marker);
      markers.push(marker);
    }

    if (typeof state.clusterGroup.addLayers === 'function') {
      state.clusterGroup.addLayers(markers);
    } else {
      markers.forEach((m) => state.clusterGroup.addLayer(m));
    }
  }

  function updateMarkerHighlights() {
    for (const [uid, marker] of state.markersById.entries()) {
      const b = state.filtered.find((x) => x._uid === uid);
      if (!b) continue;
      const isActive = uid === state.selectedId;
      marker.setIcon(createPinIcon(b, isActive));
      marker.setZIndexOffset(isActive ? 1000 : 0);
    }
  }

  // Step 1: Fly/focus on marker, highlight, show non-blocking bottom mini bar (no popup!)
  function selectBranchStep1(branch, switchMobileToMap = false) {
    if (!state.map || !hasValidCoord(branch)) { closeMiniBar(); openDetailModal(branch); return; }
    state.selectedId = branch._uid;
    updateMarkerHighlights();

    // Update list card selection highlight
    el.branchList.querySelectorAll('.branch-card').forEach((card) => {
      card.classList.toggle('selected', card.getAttribute('data-uid') === branch._uid);
    });

    if (switchMobileToMap && window.innerWidth <= 820) {
      setMobileView('map');
    }

    showNearby(branch);

    renderMiniBar(branch);
  }

  function renderMiniBar(branch) {
    const t = I18N[state.lang];
    el.miniAvatarWrap.innerHTML = renderAvatarHtml(branch);
    el.miniTitle.textContent = getBranchTitle(branch);

    const subParts = [getProvinceLabel(branch)];
    if (Number.isFinite(branch._distKm)) subParts.push(formatDistance(branch._distKm));
    if (branch.phone) subParts.push(branch.phone);
    if (!hasValidCoord(branch)) subParts.push(t.noCoord);
    el.miniSub.textContent = subParts.filter(Boolean).join(' · ');

    el.btnMiniDetail.textContent = t.detailBtn;
    el.btnMiniNav.textContent = t.navBtn;

    const mapsUrl = getMapsUrl(branch);
    if (mapsUrl) {
      el.btnMiniNav.href = mapsUrl;
      el.btnMiniNav.classList.remove('hidden');
    } else {
      el.btnMiniNav.classList.add('hidden');
    }

    el.miniBar.classList.remove('hidden');
    renderNearStrip(branch);
  }

  // Nearby: when a branch is selected, show it plus its nearest NEAR_COUNT branches
  function computeNearby(branch) {
    if (!hasValidCoord(branch)) return [];
    return state.branches
      .filter((b) => b._uid !== branch._uid && hasValidCoord(b))
      .map((b) => ({ b, d: haversineKm(branch.lat, branch.lon, b.lat, b.lon) }))
      .sort((x, y) => x.d - y.d)
      .slice(0, NEAR_COUNT);
  }

  function showNearby(branch, refit = true) {
    if (!state.map || !state.nearLayer) return;
    state.nearLayer.clearLayers();
    state.nearList = computeNearby(branch);
    if (!hasValidCoord(branch)) {
      if (!state.map.hasLayer(state.clusterGroup)) state.map.addLayer(state.clusterGroup);
      return;
    }
    if (state.map.hasLayer(state.clusterGroup)) state.map.removeLayer(state.clusterGroup);
    state.nearList.forEach((x, i) => {
      const m = L.marker([x.b.lat, x.b.lon], {
        title: getBranchTitle(x.b),
        icon: L.divIcon({
          className: 'custom-pin',
          html: `<div class="near-pin">${i + 1}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        }),
        zIndexOffset: 500 - i
      });
      m.bindTooltip(`${i + 1}. ${escapeHtml(getBranchTitle(x.b))} · ${formatDistance(x.d)}`, { direction: 'top', offset: [0, -10] });
      m.on('click', () => selectBranchStep1(x.b, false));
      state.nearLayer.addLayer(m);
    });
    const sel = L.marker([branch.lat, branch.lon], { title: getBranchTitle(branch), icon: createPinIcon(branch, true), zIndexOffset: 1000 });
    sel.on('click', () => openDetailModal(branch));
    state.nearLayer.addLayer(sel);
    if (!refit) return;
    const pts = [[branch.lat, branch.lon]].concat(state.nearList.map((x) => [x.b.lat, x.b.lon]));
    const mobile = window.innerWidth <= 820;
    state.map.fitBounds(L.latLngBounds(pts), {
      paddingTopLeft: [30, 40],
      paddingBottomRight: [30, mobile ? 190 : 170],
      maxZoom: 15,
      animate: false
    });
  }

  function hideNearby() {
    state.nearList = [];
    if (state.nearLayer) state.nearLayer.clearLayers();
    if (state.map && state.clusterGroup && !state.map.hasLayer(state.clusterGroup)) state.map.addLayer(state.clusterGroup);
    if (el.nearStrip) el.nearStrip.classList.add('hidden');
  }

  function renderNearStrip(branch) {
    if (!el.nearStrip) return;
    const t = I18N[state.lang];
    if (!state.nearList.length) {
      el.nearStrip.classList.add('hidden');
      return;
    }
    el.nearStrip.innerHTML =
      `<span class="near-title">${escapeHtml(t.nearby)}</span>` +
      state.nearList
        .map(
          (x, i) =>
            `<button type="button" class="near-chip" data-uid="${escapeHtml(x.b._uid)}"><b>${i + 1}</b> ${escapeHtml(getBranchTitle(x.b))} <span>${formatDistance(x.d)}</span></button>`
        )
        .join('');
    el.nearStrip.querySelectorAll('.near-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = state.branches.find((x) => x._uid === btn.getAttribute('data-uid'));
        if (b) selectBranchStep1(b, false);
      });
    });
    el.nearStrip.scrollLeft = 0;
    el.nearStrip.classList.remove('hidden');
  }

  function closeMiniBar() {
    state.selectedId = null;
    el.miniBar.classList.add('hidden');
    hideNearby();
    updateMarkerHighlights();
    el.branchList.querySelectorAll('.branch-card.selected').forEach((c) => c.classList.remove('selected'));
  }

  // Step 2: Open full detail modal
  function openDetailModal(branch) {
    state.detailId = branch._uid;
    const t = I18N[state.lang];
    const title = getBranchTitle(branch);
    el.detailProvinceBadge.textContent = getProvinceLabel(branch);
    el.detailTitle.textContent = title;

    if (hasUsablePhoto(branch)) {
      const src = escapeHtml(branch.image);
      el.detailPhotoBox.innerHTML = `
        <img id="detailPhotoImg" src="${src}" alt="${escapeHtml(title)}" />
        <span class="photo-zoom-tip">${escapeHtml(t.zoomTip)}</span>`;
      const imgEl = document.getElementById('detailPhotoImg');
      if (imgEl) {
        imgEl.addEventListener('click', () => openLightbox(branch.image, title));
        imgEl.addEventListener('error', () => {
          el.detailPhotoBox.innerHTML = `<div class="detail-photo-placeholder"><div class="ph-icon">🏪</div><div>${escapeHtml(t.noPhotoText)}</div></div>`;
        });
      }
    } else {
      el.detailPhotoBox.innerHTML = `
        <div class="detail-photo-placeholder">
          <div class="ph-icon">🏪</div>
          <div>${escapeHtml(t.noPhotoText)}</div>
        </div>`;
    }

    const mapsUrl = getMapsUrl(branch);
    const coordStr = hasValidCoord(branch) ? `${branch.lat}, ${branch.lon}` : '-';
    const labels = t.labels;

    const rows = [
      { label: labels.contact, value: branch.phone || '-' },
      { label: labels.salesman, value: branch.salesman || '-' },
      {
        label: labels.mapLink,
        html: mapsUrl
          ? `<a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(labels.openLink)} ↗</a>`
          : '-'
      },
      { label: labels.coords, value: coordStr },
      { label: labels.postal, value: branch.postal_code || '-' }
    ];

    el.detailFields.innerHTML = rows
      .map(
        (r) => `
        <div class="detail-row">
          <dt>${escapeHtml(r.label)}</dt>
          <dd>${r.html ? r.html : escapeHtml(r.value)}</dd>
        </div>`
      )
      .join('');

    el.detailNavBtn.textContent = t.openGmap;
    if (mapsUrl) {
      el.detailNavBtn.href = mapsUrl;
      el.detailNavBtn.classList.remove('hidden');
    } else {
      el.detailNavBtn.classList.add('hidden');
    }

    el.detailCopyCoordBtn.textContent = t.copyCoord;
    el.detailCopyCoordBtn.disabled = !hasValidCoord(branch);
    el.detailCopyCoordBtn.onclick = () => {
      if (!hasValidCoord(branch)) return;
      navigator.clipboard
        .writeText(coordStr)
        .then(() => showToast(t.copied))
        .catch(() => showToast(t.copyFail));
    };

    el.detailModal.classList.remove('hidden');
  }

  function closeDetailModal() {
    state.detailId = null;
    el.detailModal.classList.add('hidden');
  }

  function openLightbox(src, caption) {
    el.lightboxImg.src = src;
    el.lightboxImg.alt = caption;
    el.lightboxCaption.textContent = caption;
    el.lightbox.classList.remove('hidden');
  }

  function closeLightbox() {
    el.lightbox.classList.add('hidden');
    el.lightboxImg.src = '';
  }

  function setReferencePoint(lat, lon) {
    state.refPoint = { lat, lon };
    if (state.refMarker) {
      state.refMarker.setLatLng([lat, lon]);
    } else if (state.map) {
      state.refMarker = L.circleMarker([lat, lon], {
        radius: 8,
        color: '#ef4444',
        weight: 3,
        fillColor: '#ffffff',
        fillOpacity: 1
      }).addTo(state.map);
    }
    applyFilters(false);
    if (state.filtered.length > 0 && hasValidCoord(state.filtered[0])) {
      selectBranchStep1(state.filtered[0], false);
    }
  }

  function clearReferencePoint() {
    state.refPoint = null;
    if (state.refMarker && state.map) {
      state.map.removeLayer(state.refMarker);
      state.refMarker = null;
    }
    el.btnLocate.classList.remove('active');
    applyFilters(false);
  }

  function setPickMode(on) {
    state.pickMode = on;
    el.btnPickPoint.classList.toggle('active', on);
    el.pickBanner.classList.toggle('hidden', !on);
    if (state.map) {
      state.map.getContainer().style.cursor = on ? 'crosshair' : '';
    }
    if (on && window.innerWidth <= 820) {
      setMobileView('map');
    }
  }

  function setMobileView(view) {
    state.mobileView = view;
    el.tabMap.classList.toggle('active', view === 'map');
    el.tabList.classList.toggle('active', view === 'list');
    el.mapPane.classList.toggle('active-pane', view === 'map');
    el.sidebar.classList.toggle('active-pane', view === 'list');
    if (view === 'map' && state.map) {
      // Measure the visible pane before a list selection fits its nearby markers.
      state.map.invalidateSize({ pan: false });
      if (!state.selectedId) fitFilteredBounds();
    }
  }

  function renderAll() {
    const t = I18N[state.lang];
    document.title = t.appTitle;
    const home = document.getElementById('home');
    home.title = t.home;
    home.setAttribute('aria-label', t.home);
    document.getElementById('provinceBar').setAttribute('aria-label', LodaUI.t('province'));
    el.btnClearSearch.setAttribute('aria-label', t.clearSearch);
    el.miniBar.setAttribute('aria-label', t.selectedBranch);
    for (const close of [el.btnCloseMini, el.btnCloseModal, el.btnCloseLightbox]) {
      close.setAttribute('aria-label', LodaUI.t('close'));
    }
    for (const [direction, label] of [['in', t.zoomIn], ['out', t.zoomOut]]) {
      const control = document.querySelector('.leaflet-control-zoom-' + direction);
      if (control) {
        control.title = label;
        control.setAttribute('aria-label', label);
      }
    }
    el.brandTitle.textContent = t.appTitle;
    el.lblLocate.textContent = t.locate;
    el.lblPickPoint.textContent = t.pickPoint;
    el.lblPickHint.textContent = t.pickHint;
    el.btnCancelPick.textContent = t.cancel;
    el.lblTabMap.textContent = t.tabMap;
    el.lblTabList.textContent = t.tabList;
    el.btnSearch.setAttribute('aria-label', t.search);
    el.searchInput.placeholder = t.searchPlaceholder;
    el.searchInput.setAttribute("aria-label", t.searchPlaceholder);

    renderProvinceChips();
    applyFilters(false);

    if (state.selectedId) {
      const sel = state.branches.find((b) => b._uid === state.selectedId);
      if (sel) {
        showNearby(sel, false);
        renderMiniBar(sel);
      }
    }
    if (state.detailId) {
      const branch = state.branches.find((b) => b._uid === state.detailId);
      if (!branch) return closeDetailModal();
      openDetailModal(branch);
      if (!el.lightbox.classList.contains('hidden')) {
        el.lightboxImg.alt = el.lightboxCaption.textContent = getBranchTitle(branch);
      }
    }
  }

  function bindEvents() {
    window.addEventListener('loda:preferences', () => {
      if (state.lang === LodaUI.lang) return;
      state.lang = LodaUI.lang;
      renderAll();
      state.map?.invalidateSize({ pan: false });
    });

    function updateSearch() {
      if (state.selectedId) closeMiniBar();
      state.search = el.searchInput.value.replace(/[០-៩]/g, d => String(d.charCodeAt(0) - 0x17e0));
      el.btnClearSearch.classList.toggle('hidden', !state.search);
      el.branchList.scrollTop = 0;
      applyFilters(true);
    }

    el.searchInput.addEventListener('input', updateSearch);
    el.branchSearch.addEventListener('submit', event => {
      event.preventDefault();
      if (!state.search.trim() || !state.filtered.length) {
        el.searchInput.focus();
        return;
      }
      el.searchInput.blur();
      if (state.filtered.length === 1) {
        selectBranchStep1(state.filtered[0], true);
      } else if (window.innerWidth <= 820) {
        setMobileView('list');
      }
    });

    el.btnClearSearch.addEventListener('click', () => {
      el.searchInput.value = '';
      updateSearch();
      el.searchInput.focus();
    });

    el.btnLocate.addEventListener('click', () => {
      if (!navigator.geolocation) {
        showToast(I18N[state.lang].locateFail);
        return;
      }
      el.btnLocate.classList.add('active');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setReferencePoint(pos.coords.latitude, pos.coords.longitude);
          if (window.innerWidth<=820) setMobileView("map");
        },
        () => {
          el.btnLocate.classList.remove('active');
          showToast(I18N[state.lang].locateFail);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });

    el.btnPickPoint.addEventListener('click', () => setPickMode(!state.pickMode));
    el.btnCancelPick.addEventListener('click', () => setPickMode(false));

    el.tabMap.addEventListener('click', () => setMobileView('map'));
    el.tabList.addEventListener('click', () => setMobileView('list'));

    el.miniBarClickable.addEventListener('click', () => {
      const b = state.branches.find((x) => x._uid === state.selectedId);
      if (b) openDetailModal(b);
    });
    el.btnMiniDetail.addEventListener('click', () => {
      const b = state.branches.find((x) => x._uid === state.selectedId);
      if (b) openDetailModal(b);
    });
    el.btnCloseMini.addEventListener('click', closeMiniBar);

    el.btnCloseModal.addEventListener('click', closeDetailModal);
    el.detailModal.addEventListener('click', (e) => {
      if (e.target === el.detailModal) closeDetailModal();
    });

    el.btnCloseLightbox.addEventListener('click', closeLightbox);
    el.lightbox.addEventListener('click', (e) => {
      if (e.target === el.lightbox) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!el.lightbox.classList.contains('hidden')) closeLightbox();
        else if (!el.detailModal.classList.contains('hidden')) closeDetailModal();
        else if (state.pickMode) setPickMode(false);
      }
    });
  }

  function refreshDirectory(data) {
    if (!sharedGalleryURL) return;
    const url=new URL(sharedGalleryURL);
    const request=Date.now()+'-1';
    url.searchParams.set('mode','catalog');
    url.searchParams.set('request',request);
    const script=document.createElement('script');
    script.crossOrigin='anonymous';
    const timer=setTimeout(cleanup,30000);
    function cleanup(){clearTimeout(timer);script.remove();}
    script.onerror=cleanup;
    window.lodaCatalogUpdates=snapshot=>{
      if(snapshot.request!==request)return;
      cleanup();
      if(!Object.keys(snapshot.branchOverrides||{}).length&&!Object.keys(snapshot.overrides||{}).length)return;
      state.branches=normalizeBranches(BranchData.join(data,catalog.branches,snapshot));
      if(state.selectedId&&!state.branches.some(b=>b._uid===state.selectedId)){closeMiniBar();closeDetailModal();}
      renderAll();
    };
    script.src=url.href;
    document.body.append(script);
  }

  initMap();
  bindEvents();
  renderAll();
  loadData();
})();
