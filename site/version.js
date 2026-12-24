// This guard runs before V1 initializes. V1 also works if this script fails.
(() => {
  const defaultVersion = 'v2';
  const url = new URL(location.href);
  const view = url.searchParams.get('view');
  if ((url.searchParams.get('version') || defaultVersion) !== 'v2' ||
      ['shared','directory','admin'].includes(view)) return;
  location.replace(new URL('v2/' + url.search + url.hash, url).href);
})();
