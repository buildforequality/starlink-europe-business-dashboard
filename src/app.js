import { markets, records } from "./data.js";
import { getMarketSummaries, getMonthlySeries, getPeriodRecords, summarize } from "./metrics.js";

const marketFilter = document.querySelector("#market-filter");
const periodFilter = document.querySelector("#period-filter");
const numberFormat = new Intl.NumberFormat("en-GB");
const monthFormat = new Intl.DateTimeFormat("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });

for (const market of markets) {
  const option = document.createElement("option");
  option.value = market;
  option.textContent = market;
  marketFilter.append(option);
}

function formatMonth(month) {
  return monthFormat.format(new Date(`${month}-01T00:00:00Z`));
}

function formatCount(value) {
  return numberFormat.format(value);
}

function renderBars(container, series, key, color, formatValue) {
  const width = 560;
  const height = 220;
  const left = 42;
  const right = 12;
  const top = 16;
  const bottom = 40;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maxValue = Math.max(...series.map((item) => item[key]), 1) * 1.12;
  const slot = plotWidth / series.length;
  const barWidth = Math.min(24, slot * 0.58);
  const grid = [0, 0.5, 1].map((fraction) => {
    const y = top + plotHeight * fraction;
    return `<line class="grid-line" x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"></line><text class="axis-label" x="${left - 8}" y="${y + 4}" text-anchor="end">${formatValue(Math.round(maxValue * (1 - fraction)))}</text>`;
  }).join("");
  const bars = series.map((item, index) => {
    const value = item[key];
    const barHeight = (value / maxValue) * plotHeight;
    const x = left + slot * index + (slot - barWidth) / 2;
    const y = top + plotHeight - barHeight;
    return `<g><title>${formatMonth(item.month)}: ${formatValue(value)}</title><rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="4" fill="${color}"></rect><text class="axis-label month-label" x="${x + barWidth / 2}" y="${height - 13}" text-anchor="middle">${formatMonth(item.month)}</text></g>`;
  }).join("");
  container.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${container.getAttribute("data-label")}">${grid}${bars}</svg>`;
}

function renderChurn(container, series) {
  const width = 560;
  const height = 220;
  const left = 42;
  const right = 12;
  const top = 16;
  const bottom = 40;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maxValue = Math.max(...series.map((item) => item.churnRate), 0.01) * 1.25;
  const slot = series.length > 1 ? plotWidth / (series.length - 1) : 0;
  const points = series.map((item, index) => ({
    x: left + slot * index,
    y: top + plotHeight - (item.churnRate / maxValue) * plotHeight,
    item
  }));
  const grid = [0, 0.5, 1].map((fraction) => {
    const y = top + plotHeight * fraction;
    return `<line class="grid-line" x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"></line><text class="axis-label" x="${left - 8}" y="${y + 4}" text-anchor="end">${((maxValue * (1 - fraction)) * 100).toFixed(1)}%</text>`;
  }).join("");
  const path = points.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ");
  const dots = points.map(({ x, y, item }) =>
    `<g><title>${formatMonth(item.month)}: ${(item.churnRate * 100).toFixed(2)}%</title><circle cx="${x}" cy="${y}" r="4" fill="#ec7a56" stroke="#fff" stroke-width="2"></circle></g>`
  ).join("");
  const labels = series.map((item, index) => {
    const x = series.length === 1 ? width / 2 : left + slot * index;
    return `<text class="axis-label month-label" x="${x}" y="${height - 13}" text-anchor="middle">${formatMonth(item.month)}</text>`;
  }).join("");
  container.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${container.getAttribute("data-label")}">${grid}<path d="${path}" fill="none" stroke="#ec7a56" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>${dots}${labels}</svg>`;
}

function update() {
  const selectedMarket = marketFilter.value;
  const monthCount = Number(periodFilter.value);
  const periodRecords = getPeriodRecords(records, selectedMarket, monthCount);
  const series = getMonthlySeries(periodRecords);
  const totals = summarize(periodRecords);
  const firstMonth = series[0]?.month;
  const lastMonth = series.at(-1)?.month;

  document.querySelector("#period-caption").textContent = firstMonth && lastMonth
    ? `${formatMonth(firstMonth)} — ${formatMonth(lastMonth)}`
    : "No data for this selection";
  document.querySelector("#orders-value").textContent = formatCount(totals.orders);
  document.querySelector("#orders-caption").textContent = `Orders · ${monthCount}-month period`;
  document.querySelector("#active-value").textContent = formatCount(totals.activeSites);
  document.querySelector("#growth-value").textContent = `${totals.netAdds >= 0 ? "+" : ""}${formatCount(totals.netAdds)}`;
  document.querySelector("#churn-value").textContent = `${(totals.churnRate * 100).toFixed(2)}%`;

  const demandChart = document.querySelector("#demand-chart");
  const growthChart = document.querySelector("#growth-chart");
  const churnChart = document.querySelector("#churn-chart");
  demandChart.dataset.label = "Monthly business orders";
  growthChart.dataset.label = "Monthly net site additions";
  churnChart.dataset.label = "Monthly churn rate";
  renderBars(demandChart, series, "orders", "#29a9e8", formatCount);
  renderBars(growthChart, series, "netAdds", "#49bd91", formatCount);
  renderChurn(churnChart, series);

  const marketNames = selectedMarket === "all" ? markets : [selectedMarket];
  const marketRows = getMarketSummaries(periodRecords, marketNames);
  document.querySelector("#market-table").replaceChildren(...marketRows.map((row) => {
    const tr = document.createElement("tr");
    const values = [
      row.market,
      formatCount(row.orders),
      formatCount(row.activeSites),
      `${row.netAdds >= 0 ? "+" : ""}${formatCount(row.netAdds)}`,
      `${(row.churnRate * 100).toFixed(2)}%`
    ];
    for (const [index, value] of values.entries()) {
      const cell = document.createElement(index === 0 ? "th" : "td");
      if (index === 0) cell.scope = "row";
      cell.textContent = value;
      tr.append(cell);
    }
    return tr;
  }));
}

marketFilter.addEventListener("change", update);
periodFilter.addEventListener("change", update);
update();
