const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '../site', file), 'utf8');
const names = { km: 'ខ្មែរ', en: 'English', zh: '中文' };

class Element {
  constructor(tag) { this.tag = tag; this.children = []; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(key, value) { this[key] = value; }
  querySelector(selector) {
    const [tag, cls] = selector.split('.');
    return this.children.find(el => (!tag || el.tag === tag) && el.className.split(' ').includes(cls));
  }
}

test('language selector keeps the flag language, saved choice and visible selection in sync', () => {
  const controls = new Element('div');
  const root = { dataset: {}, style: {} };
  const saved = new Map();
  vm.runInNewContext(read('preferences.js'), {
    document: {
      documentElement: root, body: { dataset: {} }, createElement: tag => new Element(tag),
      querySelectorAll: selector => selector === '[data-preferences]' ? [controls] : []
    },
    window: { addEventListener() {}, dispatchEvent() {} },
    localStorage: { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) },
    location: { search: '' }, URLSearchParams, CustomEvent: class {}
  });
  const selector = () => controls.querySelector('select.language-switch');
  assert.deepEqual(selector().children.map(o => [o.value, o.lang, o.textContent]),
    Object.entries(names).map(([code, name]) => [code, code, name]));
  for (const code of ['en', 'zh', 'km']) {
    selector().value = code;
    selector().onchange();
    assert.equal(root.lang, code);
    assert.equal(saved.get('loda:lang'), code);
    const theme = root.dataset.theme;
    controls.querySelector('.theme-switch').onclick();
    assert.notEqual(root.dataset.theme, theme);
    assert.equal(selector().value, code);
    assert.equal(root.lang, code);
    assert.equal(saved.get('loda:lang'), code);
  }
});

test('freight uses the same language switch and per-option language tags', () => {
  const freight = read('freight/index.html');
  assert.match(read('index.html'), /href="(?:\.\/)?language-flags\.css[?"]/);
  assert.match(freight, /href="\.\.\/language-flags\.css[?"]/);
  const select = freight.match(/<select\b[^>]*\bid="lang"[^>]*>([\s\S]*?)<\/select>/);
  assert.ok(select);
  assert.match(select[0], /^<select\b[^>]*class="[^"]*\blanguage-switch\b/);
  const labels = [...select[1].matchAll(/<option\b[^>]*\blang="(\w+)"[^>]*>([^<]+)<\/option>/g)];
  assert.deepEqual(Object.fromEntries(labels.map(([, code, text]) => [code, text.trim()])), names);
});

test('freight navigation uses the shared labels, keeps all destinations and marks the current page', () => {
  const nav = read('freight/index.html').match(/<nav\b[^>]*>[\s\S]*?<\/nav>/)?.[0];
  assert.ok(nav);
  assert.match(nav, /data-i18n-label="navigation"/);
  const base = new URL('https://example.org/LodaProvinceAgencyAPP/freight/');
  const links = [...nav.matchAll(/<a\b[^>]+>/g)].map(([tag]) => {
    const url = new URL(tag.match(/href="([^"]+)"/)[1], base);
    return [tag.match(/data-i18n="([^"]+)"/)[1], url.pathname + url.search];
  });
  assert.deepEqual(links, [
    ['library', '/LodaProvinceAgencyAPP/'],
    ['branchSearch', '/LodaProvinceAgencyAPP/map/'],
    ['shared', '/LodaProvinceAgencyAPP/?view=shared']
  ]);
  assert.match(nav, /<span\b[^>]*aria-current="page"[^>]*data-i18n="freight"/);
  assert.doesNotMatch(read('freight/styles.css'), /\.tabs\s*\{[^}]*display\s*:\s*none/);
});
