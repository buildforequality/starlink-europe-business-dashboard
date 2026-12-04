export function getPeriodRecords(records, market, monthCount) {
  const months = [...new Set(records.map((record) => record.month))].sort();
  const selectedMonths = new Set(months.slice(-monthCount));
  return records.filter((record) =>
    selectedMonths.has(record.month) && (market === "all" || record.market === market)
  );
}

export function summarize(records) {
  const latestMonth = records.reduce((latest, record) => record.month > latest ? record.month : latest, "");
  const latestRecords = records.filter((record) => record.month === latestMonth);
  const orders = records.reduce((total, record) => total + record.orders, 0);
  const activations = records.reduce((total, record) => total + record.activations, 0);
  const disconnects = records.reduce((total, record) => total + record.disconnects, 0);
  const startingSites = records.reduce((total, record) => total + record.startingSites, 0);

  return {
    orders,
    activeSites: latestRecords.reduce((total, record) => total + record.activeSites, 0),
    netAdds: activations - disconnects,
    churnRate: startingSites === 0 ? 0 : disconnects / startingSites
  };
}

export function getMonthlySeries(records) {
  const byMonth = new Map();
  for (const record of records) {
    const month = byMonth.get(record.month) ?? {
      month: record.month,
      orders: 0,
      activations: 0,
      disconnects: 0,
      startingSites: 0,
      activeSites: 0
    };
    month.orders += record.orders;
    month.activations += record.activations;
    month.disconnects += record.disconnects;
    month.startingSites += record.startingSites;
    month.activeSites += record.activeSites;
    byMonth.set(record.month, month);
  }

  return [...byMonth.values()]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((month) => ({
      ...month,
      netAdds: month.activations - month.disconnects,
      growthRate: month.startingSites === 0 ? 0 : (month.activations - month.disconnects) / month.startingSites,
      churnRate: month.startingSites === 0 ? 0 : month.disconnects / month.startingSites
    }));
}

export function getMarketSummaries(records, marketNames) {
  return marketNames.map((market) => ({
    market,
    ...summarize(records.filter((record) => record.market === market))
  }));
}
