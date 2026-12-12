# Beacon

A service monitoring dashboard for a ten-minute morning review. The supplied file covers eight services from 1–30 October 2026.

**Start with Search.** In the last seven days it accounted for 42,156 of 62,655 failed requests (67%). Its error rate rose from 0.84% to 2.70% and its median daily p95 rose from 264 ms to 1,102 ms. Select **View search** and choose **P95 latency** to see when the slowdown began.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/beacon-dark.png">
  <img src="docs/beacon-light.png" alt="Beacon showing the Search alert, daily error rates and the share of failures by service">
</picture>

## Run locally

Use Node.js 22.12 or newer and npm. From the repository root, run

```sh
npm ci && npm run dev
```

Open [Beacon](http://127.0.0.1:5180). Vite forwards API calls to Express on port 3002. After setup, `npm run dev` starts both processes. No database, credentials or configuration files are needed.

## Reading the dashboard

- **Error rate** divides total failures by total requests so busy services carry their share of the traffic. Changes are in percentage points.
- **P95 latency** uses the median of a service’s daily p95 readings. With all services selected, the card tracks the slowest service by this measure across both periods. The chart shows the highest p95 each day, which can come from different services. Daily percentiles alone cannot give a request-level p95 for the entire period.
- **Failed requests** counts the impact. Sort the service table by this column to find where the most requests failed.

**Daily trends** switches between error rate, p95 latency and failure count. The line charts mark the peak reading. In the single-service view, daily failure bars sit beside the trend so you can compare timing.

**Failure share** groups the three services with the most failures and combines the rest. Select a slice or its legend entry to compare traffic share with failure share. For example, Search handled 15.0% of requests but accounted for 67.3% of recorded failures in the default week.

The default window ends on the latest date in the file. Choose 7, 14 or 30 days, or enter an inclusive date range. Comparisons use the immediately preceding period of equal length. If the file starts too late for that comparison, Beacon hides changes and alerts. Single-day views omit trend charts.

An alert requires complete readings for the metric in both periods, a rise of at least 50%, and an increase of at least 0.5 percentage points in error rate or 100 ms in latency. Beacon shows the highest priority service, ranking simultaneous issues first and breaking ties by failure count.

## Data decisions

Express reads [the JSON file](data/service-usage.json) at startup. [Cleaning](backend/data.js) keeps 239 of 241 rows using date, normalized service name and region as the key.

| Observation | Handling |
| --- | --- |
| Duplicate payments-api row on 12 Oct | Counted once. |
| Payments-API and payments-api disagree on 19 Oct | Kept the consistently lowercase spelling with 95,398 requests. The conflicting row needs source verification. |
| Missing web-gateway on 19 Oct | Left the day missing. Dashed lines bridge gaps visually. Totals use recorded values only. |
| Missing p95 for media-resize on 5 Oct and auth-api on 15 Oct | Skipped those latency readings and kept the request counts. |
| Search cost of −$130.28 on 9 Oct | Excluded the cost pending confirmation of a possible credit. Kept the other metrics. |

## Code and checks

[Express](backend/app.js) serves `/api/services`, `/api/health` and `/api/dashboard`. Try [14 days of Search](http://127.0.0.1:3002/api/dashboard?service=search&days=14) or [a custom range](http://127.0.0.1:3002/api/dashboard?from=2026-10-12&to=2026-10-14). The backend calculates [metrics](backend/analytics.js) and [alerts](backend/insights.js) in memory. [React](frontend/src/App.jsx) renders the results with Tailwind CSS and Recharts.

- `npm test` runs the Node tests for cleaning, date windows, calculations, alerts and API responses.
- `npm run build` creates the production frontend in `frontend/dist`.
- To see [the dashed curves](docs/missing-data.png), select **web-gateway** and **Last 14 days**. Hover over 19 Oct. The gateway has no record that day. Switch to **All services** to see a partial day with 7 of 8 records. Amber dashes flag both cases without adding estimates to the totals.

## What I would change

I would calibrate the alert thresholds against each service’s latency and reliability targets. The current thresholds are simple starting assumptions. A 100 ms increase could be serious for a gateway and routine for a reporting job.
