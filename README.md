# [Meridian][app]

[app]: http://127.0.0.1:5180

Ten minutes to check eight services. **Where would you start?**

I’d pick **Search**. From 24–30 October 2026, it handled **15% of traffic** and accounted for **67.3% of failures**.

[<picture><source media="(prefers-color-scheme: dark)" srcset="docs/meridian-dark.png"><img src="docs/meridian-light.png" alt="Meridian shows Search handling 15% of traffic and 67.3% of failures."></picture>][app]

Try **View search** → **Last 14 days** → **P95 latency**. Daily p95 climbed from 225 ms on 20 October to 1,389 ms on 30 October. That last day alone saw 9,911 failures.

## Run locally

Use Node.js 22.12+ and npm. Run from the project root.

```sh
npm ci && npm run dev
```

Open [the local dashboard](http://127.0.0.1:5180). The Express API on port 3002 reads [the JSON file](data/service-usage.json) directly.

- `npm test` checks data handling, alerts and API responses.
- `npm run build && npm start` serves the production dashboard and API together on port 3002 or the host’s `PORT`. Stop the dev server first if you’re using 3002.

## Why Search got an Action badge

Compare 24–30 October with the previous week. Search’s error rate rose from 0.84% to 2.70%. Its median daily p95 jumped from 264 ms to 1,102 ms.

**Action** means both metrics crossed their [alert thresholds](backend/insights.js). **Watch** means one did. Each metric needs complete readings in both periods and a rise of at least 50%. To keep small fluctuations quiet, the increase also has to reach 0.5 percentage points for error rate or 100 ms for latency.

Why use the median? The file gives one p95 per service per day. Computing a true weekly p95 would require the underlying response times.

## Where two rows went

[Cleaning](backend/data.js) kept 239 of 241 rows. I dropped one exact duplicate and kept the lowercase `payments-api` record when two entries conflicted on 19 October.

I skipped two missing p95 readings and one negative cost but kept the request counts. For `web-gateway`, 19 October is missing entirely. The [dashed curve and striped slot](docs/missing-data.png) mark that gap without counting it as zero failures.

## What I’d improve next

- Give each service its own alert thresholds. A gateway and a reporting job have different latency budgets.
- Overlay deployments on the charts to see what changed around 20 October.
