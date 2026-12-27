// All library bookmarks, including explicit V1 links, now open V2.
(() => {
  const url = new URL(location.href);
  const view = url.searchParams.get('view');
  if (view === 'shared' || view === 'admin') return;
  if (url.searchParams.has('version')) url.searchParams.set('version','v2');
  const target = new URL(view === 'directory' ? 'map/' : 'v2/',url);
  if (view === 'directory') url.searchParams.delete('view');
  target.search = url.search;
  target.hash = url.hash;
  location.replace(target.href);
})();
