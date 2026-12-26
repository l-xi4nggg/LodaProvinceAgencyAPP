(() => {
  const root = '/LodaProvinceAgencyAPP/';
  if (location.origin !== 'https://l-xi4nggg.github.io' || !location.pathname.startsWith(root)) return;
  const id = 'G-796N79D3F8';
  window.dataLayer = window.dataLayer || [];
  function tag() { window.dataLayer.push(arguments); }
  tag('js', new Date());
  tag('config', id, {
    page_location: location.origin + location.pathname,
    page_referrer: document.referrer.split(/[?#]/)[0],
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.append(script);

  // Count one request per user action, including sets that click several links.
  window.trackAssetDownload = (mode, count) => {
    const view = new URLSearchParams(location.search).get('view') || 'posters';
    tag('event', 'asset_download', {
      download_mode: mode,
      item_count: count,
      asset_type: mode === 'set' || new URLSearchParams(location.search).get('fb') === 'sets' ? 'facebook' :
        view === 'covers' ? 'posters' :
        ['profiles','posters','videos','tutorials','facebook','captions'].includes(view) ? view : 'other'
    });
  };
  document.addEventListener('click', event => {
    if (event.isTrusted && event.target.closest?.('a[download]')) window.trackAssetDownload('single', 1);
    if (event.isTrusted && event.target.closest?.('#branchSearch')) tag('event', 'map_open');
  }, true);
})();
