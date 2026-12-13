function estimate({origin, destination, mode, goods, weight, length, width, height}, prices) {
  if (goods === 'special') return {error:'special'};
  if (goods === 'shopping' && origin !== 'foshan') return {error:'shopping'};
  if (goods === 'promo' && (origin !== 'foshan' || mode !== 'sea')) return {error:'promo'};
  const cube = Number((length * width * height).toPrecision(15));
  if (![weight,length,width,height,cube].every(n => Number.isFinite(n) && n > 0)) return {error:'input'};
  const volume = cube / 1e6, equivalent = weight / 1000, dimensional = cube / 6000;
  const density = weight / volume;
  const zone = destination === 'pp' ? 0 : 1;
  let kind = goods, rates, quantity = Math.max(volume, equivalent);
  if (goods === 'promo') {
    if (volume <= 1 || Number(density.toPrecision(15)) >= 300) return {error:'promo'};
    rates = prices.promo;
  } else if (goods === 'shopping') {
    rates = prices.shopping[mode];
  } else if (weight < 50 && volume < 0.3) {
    kind = 'express';
    quantity = Math.max(0.1, weight, dimensional);
    rates = prices.express;
  } else if (equivalent > volume) {
    kind = 'heavy';
    rates = prices.heavy[mode];
  } else {
    kind = volume >= 1 ? 'bulk' : 'standard';
    rates = prices.general[origin]?.[mode]?.[kind];
  }
  if (!rates) return {error:'consult'};
  const rate = rates[zone];
  const cents = Math.round(Number((quantity * rate * 100).toPrecision(15)));
  if (!Number.isSafeInteger(cents) || !volume) return {error:'input'};
  return {kind, quantity, rate, volume, equivalent, dimensional, density, total:cents/100};
}
if (typeof module !== 'undefined') module.exports = estimate;
