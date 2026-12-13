const test = require('node:test');
const assert = require('node:assert/strict');
const estimate = require('../site/freight/calculator.js');
const prices = require('../site/freight/prices.js');

const quote = (product, changes = {}) => estimate({
  origin:'foshan', destination:'pp', mode:'sea', goods:'special', product,
  weight:100, length:50, width:100, height:100, ...changes
}, prices);
const parcel = {weight:2, length:10, width:10, height:10};
const tiny = {...parcel, weight:0.05, length:1};

function noQuote(result) {
  assert.ok(result.error);
  assert.equal(result.total, undefined);
}

// Expected USD/m³ and USD/kg, independently transcribed from the special goods sheet.
const rows = [
  ['electronics', 199, 2.5, {mode:'road', count:4}],
  ['electronics', 189, 2.5, {count:19}],
  ['appliances', 189, 2.5, {count:19}],
  ['replica', 189, 2.5, {count:5}],
  ['alcohol', 180, 2.5],
  ['battery', 400, 2.5],
  ['phone', 400, 2.5],
  ['hazardous', 280, 2.5],
  ['mildLiquid', 189, 1.4],
  ['chemicalLiquid', 250, 1.4],
  ['powder', 250, 2.5],
  ['machinery', 199, 2.5]
];
for (const [product, freight, express, options = {}] of rows) {
  test('special tariffs for ' + product + ' by ' + (options.mode || 'sea'), () => {
    const large = quote(product, options);
    assert.equal(large.rate, freight);
    assert.equal(large.quantity, 0.5);
    assert.equal(large.total, freight * 0.5);
    const small = quote(product, {...parcel, ...options});
    assert.equal(small.rate, express);
    assert.equal(small.quantity, 2);
    assert.equal(small.total, express * 2);
  });
}

test('special freight starts at either exact threshold, with no general bulk discount', () => {
  assert.equal(quote('alcohol', {length:29.99, weight:49.99}).rate, 2.5);
  assert.equal(quote('alcohol', {length:30, weight:49.99}).total, 54);
  assert.equal(quote('alcohol', {length:20, weight:50}).total, 36);
  assert.equal(quote('alcohol', {length:150}).total, 270);
  assert.equal(quote('alcohol', {...parcel, length:60, weight:0.5}).total, 2.5);
});

test('electronics and appliances enforce exclusive shipment limits and whole positive counts', () => {
  for (const [product, mode, limit] of [
    ['electronics','road',5], ['electronics','sea',20], ['appliances','sea',20]
  ]) {
    for (const count of [undefined, 0, -1, 1.5, limit, limit + 1]) {
      noQuote(quote(product, {mode, count}));
      noQuote(quote(product, {...parcel, mode, count}));
    }
  }
});

test('unlisted products and routes never fall through to a general rate', () => {
  noQuote(quote(undefined));
  noQuote(quote('unknown'));
  for (const options of [{origin:'yiwu'}, {destination:'province'}]) {
    noQuote(quote('electronics', {...options, count:1}));
    noQuote(quote('electronics', {...options, mode:'road', count:1}));
    noQuote(quote('replica', {...options, count:4}));
  }
  for (const product of ['appliances', 'alcohol', 'battery', 'machinery', 'replica']) {
    noQuote(quote(product, {mode:'road', count:1}));
  }
});

test('replicas below five use general rates and minimum, from five use the special tariff', () => {
  for (const count of [undefined, 0, 1.5]) noQuote(quote('replica', {count}));
  assert.equal(quote('replica', {count:4}).rate, 159);
  assert.equal(quote('replica', {...parcel, count:4}).rate, 1.4);
  assert.equal(quote('replica', {...tiny, count:4}).total, 0.14);
  assert.equal(quote('replica', {...tiny, count:5}).total, 0.25);
});

test('chemical liquid has a separate minimum despite matching the mild liquid express rate', () => {
  assert.equal(quote('chemicalLiquid', tiny).total, 0.25);
  assert.equal(quote('mildLiquid', tiny).total, 0.14);
  assert.equal(quote('chemicalLiquid', {...tiny, weight:0.2}).total, 0.28);
});

test('vehicles stay on volume rates, separated batteries add a weight-based charge', () => {
  assert.equal(quote('vehicle').total, 200);
  assert.equal(quote('vehicle', {length:20, weight:40}).total, 80);
  const split = quote('separated', {batteryWeight:8});
  assert.equal(split.rate, 199);
  assert.equal(split.quantity, 0.5);
  assert.equal(split.total, 119.5);
  assert.equal(quote('separated', {length:20, weight:40, batteryWeight:8}).total, 59.8);
  for (const batteryWeight of [undefined, 0, -1, NaN, Infinity]) {
    noQuote(quote('separated', {batteryWeight}));
  }
});

test('phones charge by weight starting at $0.14 without the standard 100 g floor', () => {
  assert.equal(quote('phone', {...tiny, weight:0.01}).total, 0.14);
  assert.equal(quote('phone', {...tiny, weight:0.056}).total, 0.14);
  assert.equal(quote('phone', {...tiny, weight:0.08}).total, 0.20);
  assert.equal(quote('battery', {...tiny, weight:0.08}).total, 0.25);
  assert.equal(quote('phone', {...parcel, weight:0.01}).total, 0.42);
});

test('dense cargo keeps the product tariff on the weight-equivalent volume', () => {
  assert.equal(quote('machinery', {weight:600}).total, 119.4);
  assert.equal(quote('battery', {weight:600}).total, 240);
});

test('sea cargo names and optional counts never multiply a whole-shipment quote', () => {
  for (const product of ['phone','machinery','battery','chemicalLiquid','alcohol']) {
    for (const size of [{},parcel]) {
      const base = quote(product, size);
      const annotated = quote(product, {...size, count:23, cargoName:'Custom <name>'});
      assert.equal(annotated.total, base.total);
      assert.equal(annotated.quantity, base.quantity);
      for (const count of [0,-1,1.5,Infinity,NaN,Number.MAX_SAFE_INTEGER+1]) {
        noQuote(quote(product, {...size, count}));
      }
    }
  }
});

test('free text alone never selects a tariff and cannot override limits', () => {
  noQuote(quote('other', {cargoName:'Phone', count:1}));
  noQuote(quote('', {cargoName:'Air conditioner', count:1}));
  noQuote(quote('electronics', {cargoName:'Computer', count:20}));
  assert.equal(quote('electronics', {cargoName:'Computer', count:19}).total, 94.5);
  assert.equal(quote('appliances', {cargoName:'AC', count:19}).total, 94.5);
  noQuote(quote('appliances', {cargoName:'AC', count:20}));
});
