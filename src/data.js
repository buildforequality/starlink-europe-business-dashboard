const marketInputs = [
  { market: "United Kingdom", startingSites: 5700, orders: 205, orderGrowth: 0.032, activationRate: 0.68, churnRate: 0.011 },
  { market: "Germany", startingSites: 4200, orders: 158, orderGrowth: 0.038, activationRate: 0.65, churnRate: 0.012 },
  { market: "France", startingSites: 3650, orders: 142, orderGrowth: 0.035, activationRate: 0.64, churnRate: 0.013 },
  { market: "Italy", startingSites: 2800, orders: 108, orderGrowth: 0.041, activationRate: 0.63, churnRate: 0.014 },
  { market: "Spain", startingSites: 2400, orders: 96, orderGrowth: 0.045, activationRate: 0.66, churnRate: 0.012 },
  { market: "Nordics", startingSites: 3150, orders: 121, orderGrowth: 0.036, activationRate: 0.67, churnRate: 0.010 },
  { market: "Ireland", startingSites: 1200, orders: 68, orderGrowth: 0.040, activationRate: 0.62, churnRate: 0.018 }
];

const seasonality = [0.92, 0.94, 1.01, 1.04, 1.08, 1.02, 0.96, 0.91, 1.03, 1.09, 1.13, 1.17];
const activationFactors = [0.25, 0.40, 0.65, 0.90, 1.00, 0.95, 0.90, 0.82, 0.95, 1.05, 1.10, 1.15];

// Fabricated scenario: an early contraction followed by recovery, not Starlink operational data.
export const markets = marketInputs.map(({ market }) => market);
export const records = marketInputs.flatMap((input) => {
  let activeSites = input.startingSites;

  return seasonality.map((season, index) => {
    const orders = Math.round(input.orders * (1 + input.orderGrowth * index) * season);
    const startingSites = activeSites;
    const activations = Math.round(orders * input.activationRate * activationFactors[index]);
    const disconnects = Math.round(startingSites * input.churnRate);
    activeSites = startingSites + activations - disconnects;

    return {
      month: `2025-${String(index + 1).padStart(2, "0")}`,
      market: input.market,
      orders,
      activations,
      disconnects,
      startingSites,
      activeSites
    };
  });
});
