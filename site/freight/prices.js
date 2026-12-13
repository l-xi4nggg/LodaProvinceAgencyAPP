// Each pair is [Phnom Penh, provinces] in USD.
const freightPrices = {
  date: '2026-12-14', shoppingDate: '2026-07-17', cityDelivery: 4,
  express: [1.4, 1.7],
  general: {
    foshan: {
      road: { standard: [179,205], bulk: [169,195] },
      sea: { standard: [159,185], bulk: [149,175] }
    },
    yiwu: { sea: { standard: [195,220], bulk: [185,210] } }
  },
  promo: [145,170],
  heavy: { road: [179,205], sea: [169,195] },
  shopping: { road: [165,190], sea: [150,175] },
  // Special cargo sheet: freight in USD/m³, express in USD/kg, minimum per shipment.
  // No effective date or other corridors were supplied for this sheet.
  special: {
    foshan: {
      pp: {
        road: {
          electronics: { freight:199, express:2.5, limitExclusive:5 }
        },
        sea: {
          appliances:     { freight:189, express:2.5, limitExclusive:20 },
          electronics:    { freight:189, express:2.5, limitExclusive:20 },
          replica:        { freight:189, express:2.5, minimum:0.25, generalBelow:5, generalMinimum:0.14 },
          alcohol:        { freight:180, express:2.5, minimum:0.25 },
          battery:        { freight:400, express:2.5, minimum:0.25 },
          phone:          { freight:400, express:2.5, minimum:0.14 },
          vehicle:        { freight:400 },
          separated:      { freight:199, batteryPerKg:2.5 },
          hazardous:      { freight:280, express:2.5, minimum:0.25 },
          mildLiquid:     { freight:189, express:1.4 },
          chemicalLiquid: { freight:250, express:1.4, minimum:0.25 },
          powder:         { freight:250, express:2.5, minimum:0.25 },
          machinery:      { freight:199, express:2.5, documentFeeCNY:1200 }
        }
      }
    }
  }
};
if (typeof module !== 'undefined') module.exports = freightPrices;
