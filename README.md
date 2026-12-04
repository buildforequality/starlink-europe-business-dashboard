# Starlink Europe Business Operations Dashboard

A lightweight dashboard for exploring Europe-focused business demand, growth, and churn. It runs locally in a browser and uses no external APIs or dependencies.

## View it on GitHub

The dashboard is a static site, so viewing the repository source on GitHub does not render it as a website. GitHub Pages deployment is configured in `.github/workflows/pages.yml`; after Pages is enabled for the repository, pushes to `main` deploy the dashboard to <https://buildforequality.github.io/starlink-europe-business-dashboard/>.

This repository is public, and the dashboard is publicly accessible at the GitHub Pages URL above. Pushes to `main` automatically redeploy the site.

## Run it

Use Node.js 18 or newer:

```sh
npm test
npm run start
```

Then open the local URL printed by the server (usually <http://localhost:4173>). The server serves static files only.

## Demo data

The dashboard currently uses **illustrative demo data only**. All figures are fabricated for demonstrating the dashboard and are not actual Starlink results. The fixed, reproducible dataset is generated in `src/data.js` for seven markets, including Ireland, over 12 months. The demo scenario intentionally shows two months of Europe-wide negative net growth, followed by recovery and positive net adds across the full year.

To connect a real source, replace `src/data.js` with an adapter that returns records in the same shape:

```js
{
  month: "2025-01",       // YYYY-MM
  market: "Germany",
  orders: 120,            // business orders received in the month
  activations: 78,        // service locations activated in the month
  disconnects: 18,        // service locations disconnected in the month
  startingSites: 1400,    // active locations at the beginning of the month
  activeSites: 1460       // active locations at the end of the month
}
```

Keep the market list and record fields aligned with the source, and preserve the `activeSites = startingSites + activations - disconnects` relationship. For production data, add a secure backend ingestion layer and do not put credentials or private API keys in this static frontend.

## Metric definitions

- **Orders (demand):** business orders received during the selected period.
- **Active sites:** active service locations at the end of the latest month in the selected period.
- **Net adds:** activations minus disconnects. Net adds can be negative in months when disconnects exceed activations.
- **Monthly net growth rate:** net adds divided by opening active sites for that month. It can be negative; the full-period net adds KPI sums monthly net adds.
- **Churn rate:** disconnects divided by opening active sites. The selected-period KPI is the weighted average of monthly market churn rates (sum of disconnects divided by sum of opening sites across selected market-months); it is not cumulative or annualized.
- **Monthly trend charts:** orders, net growth rate, and monthly churn rate for each month.

Filters select one market or all seven and the latest 3, 6, or 12 months available in the dataset.
