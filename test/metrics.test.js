import test from "node:test";
import assert from "node:assert/strict";
import { records, markets } from "../src/data.js";
import { getMarketSummaries, getMonthlySeries, getPeriodRecords, summarize } from "../src/metrics.js";

test("period filter selects the latest months and optional market", () => {
  const selected = getPeriodRecords(records, "Germany", 3);
  assert.equal(new Set(selected.map((record) => record.month)).size, 3);
  assert.ok(selected.every((record) => record.market === "Germany"));
  assert.equal(selected[0].month, "2025-10");
  assert.equal(selected.at(-1).month, "2025-12");
});

test("summary uses the last month's installed base and period totals", () => {
  const selected = getPeriodRecords(records, "all", 3);
  const result = summarize(selected);
  const lastMonth = selected.filter((record) => record.month === "2025-12");
  const expectedActiveSites = lastMonth.reduce((total, record) => total + record.activeSites, 0);
  const expectedDisconnects = selected.reduce((total, record) => total + record.disconnects, 0);
  const expectedStartingSites = selected.reduce((total, record) => total + record.startingSites, 0);

  assert.equal(result.activeSites, expectedActiveSites);
  assert.equal(result.netAdds, selected.reduce((total, record) => total + record.activations - record.disconnects, 0));
  assert.equal(result.orders, selected.reduce((total, record) => total + record.orders, 0));
  assert.equal(result.churnRate, expectedDisconnects / expectedStartingSites);
});

test("monthly series aggregates markets and computes monthly churn", () => {
  const selected = getPeriodRecords(records, "all", 3);
  const series = getMonthlySeries(selected);
  assert.equal(series.length, 3);
  assert.equal(series[0].orders, selected.filter((record) => record.month === series[0].month)
    .reduce((total, record) => total + record.orders, 0));
  assert.equal(series[0].churnRate, series[0].disconnects / series[0].startingSites);
  assert.equal(series[0].growthRate, series[0].netAdds / series[0].startingSites);
});

test("each market's active site balance reconciles month to month", () => {
  for (const market of markets) {
    const marketRecords = records.filter((record) => record.market === market);
    for (const record of marketRecords) {
      assert.equal(record.activeSites, record.startingSites + record.activations - record.disconnects);
    }
    for (let index = 1; index < marketRecords.length; index += 1) {
      assert.equal(marketRecords[index].startingSites, marketRecords[index - 1].activeSites);
    }
  }
});

test("market breakdown only includes requested markets", () => {
  const selected = getPeriodRecords(records, "all", 3);
  const summaries = getMarketSummaries(selected, ["France", "Spain"]);
  assert.deepEqual(summaries.map((summary) => summary.market), ["France", "Spain"]);
});

test("Ireland and Europe show early contraction followed by full-year recovery", () => {
  assert.ok(markets.includes("Ireland"));
  const allMonths = getMonthlySeries(getPeriodRecords(records, "all", 12));
  const irelandMonths = getMonthlySeries(getPeriodRecords(records, "Ireland", 12));

  assert.ok(allMonths[0].netAdds < 0);
  assert.ok(allMonths[1].netAdds < 0);
  assert.ok(allMonths.slice(2).every((month) => month.netAdds > 0));
  assert.ok(allMonths.reduce((total, month) => total + month.netAdds, 0) > 0);
  assert.ok(irelandMonths[0].netAdds < 0);
  assert.ok(irelandMonths[1].netAdds < 0);
  assert.ok(irelandMonths.slice(2).every((month) => month.netAdds > 0));
  assert.ok(irelandMonths.reduce((total, month) => total + month.netAdds, 0) > 0);
  assert.ok(allMonths.every((month) => month.churnRate >= 0));
});
