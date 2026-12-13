// Choose the tariff before calculating weights. Missing routes must never use general prices.
function specialTerms({origin, destination, mode, product, count, batteryWeight}, prices) {
  const route = prices.special[origin]?.[destination]?.[mode];
  if (!route) return {error:'specialRoute'};
  if (!product) return {error:'chooseProduct'};
  const tariff = route[product];
  if (!tariff?.freight) return {error:'consult'};
  if (tariff.limitExclusive || tariff.generalBelow || count !== undefined) {
    if (!Number.isSafeInteger(count) || count < 1) return {tariff, error:'count'};
    if (tariff.limitExclusive && count >= tariff.limitExclusive) return {tariff, error:'limit'};
  }
  if (tariff.batteryPerKg && !(Number.isFinite(batteryWeight) && batteryWeight > 0)) {
    return {tariff, error:'batteryWeight'};
  }
  return {tariff, useGeneral: !!tariff.generalBelow && count < tariff.generalBelow};
}

function estimate(input, prices) {
  const {origin, destination, mode, goods, weight, length, width, height, batteryWeight} = input;
  const special = goods === 'special' ? specialTerms(input, prices) : null;
  if (special?.error) return {error:special.error};
  if (goods === 'shopping' && origin !== 'foshan') return {error:'shopping'};
  if (goods === 'promo' && (origin !== 'foshan' || mode !== 'sea')) return {error:'promo'};
  const cube = Number((length * width * height).toPrecision(15));
  if (![weight,length,width,height,cube].every(n => Number.isFinite(n) && n > 0)) return {error:'input'};
  const volume = cube / 1e6, equivalent = weight / 1000, dimensional = cube / 6000;
  const density = weight / volume;
  const zone = destination === 'pp' ? 0 : 1;
  const express = weight < 50 && volume < 0.3;
  const expressKg = Math.max(weight, dimensional);
  let kind = goods, rate, quantity = Math.max(volume, equivalent);
  let minimum = 0, batteryCharge = 0;
  if (special && !special.useGeneral) {
    const {tariff} = special;
    minimum = tariff.minimum ?? 0;
    if (express && tariff.express) {
      kind = 'express';
      quantity = input.product === 'phone' ? expressKg : Math.max(0.1, expressKg);
      rate = tariff.express;
    } else {
      rate = tariff.freight;
      if (tariff.batteryPerKg) batteryCharge = batteryWeight * tariff.batteryPerKg;
    }
  } else if (goods === 'promo') {
    if (volume <= 1 || Number(density.toPrecision(15)) >= 300) return {error:'promo'};
    rate = prices.promo[zone];
  } else if (goods === 'shopping') {
    rate = prices.shopping[mode]?.[zone];
  } else if (express) {
    kind = 'express';
    quantity = Math.max(0.1, expressKg);
    rate = prices.express[zone];
  } else if (equivalent > volume) {
    kind = 'heavy';
    rate = prices.heavy[mode]?.[zone];
  } else {
    kind = volume >= 1 ? 'bulk' : 'standard';
    rate = prices.general[origin]?.[mode]?.[kind]?.[zone];
  }
  if (!Number.isFinite(rate)) return {error:'consult'};
  if (special?.useGeneral) minimum = special.tariff.generalMinimum;
  const subtotal = quantity * rate + batteryCharge;
  const cents = Math.round(Number((Math.max(subtotal, minimum) * 100).toPrecision(15)));
  if (!Number.isSafeInteger(cents) || !volume) return {error:'input'};
  return {kind, quantity, rate, volume, equivalent, dimensional, density, total:cents/100,
    minimum, minimumApplied:subtotal < minimum, batteryCharge, useGeneral:!!special?.useGeneral};
}
if (typeof module !== 'undefined') module.exports = estimate;
