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
