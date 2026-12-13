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
  shopping: { road: [165,190], sea: [150,175] }
};
if (typeof module !== 'undefined') module.exports = freightPrices;
