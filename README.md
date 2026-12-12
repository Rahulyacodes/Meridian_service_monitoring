[![Meridian · Search handled 15% of traffic and accounted for 67.3% of failures, 24–30 October 2026](docs/meridian-brief.svg)][app]

**Eight services. Ten minutes. Who gets your first call?**

Try **[Meridian][app]** live or [run it locally](#run-locally) to explore all 30 days.

> Render spins down the app after 15 minutes of inactivity. The first visit after that may take about a minute to load.

[app]: https://meridian-service-monitoring.onrender.com/

## The morning check

I’d call the **Search** team. From 24–30 October, Search handled fewer requests than the week before, yet failures more than tripled. My first question would be “What changed around 20 October?”

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/meridian-dark.png">
  <img src="docs/meridian-light.png" alt="Meridian flags Search and shows its 42,156 failures out of 62,655 across eight services.">
</picture>

[Light view](docs/meridian-light.png) · [Dark view](docs/meridian-dark.png) · [Inspect the data](data/service-usage.json)

## Investigate the alert

<details>
<summary><strong>When did Search start slowing down?</strong></summary>

Choose **View search → Last 14 days → P95 latency**. On 20 October, daily p95 was 225 ms. By 30 October it reached **1,389 ms**, with 9,911 failures that day alone.

![Search latency and daily failures rise together after 20 October.](docs/search-latency.png)

</details>

<details>
<summary><strong>Why did Search get an Action badge?</strong></summary>

| Search | 17–23 Oct | 24–30 Oct |
| --- | ---: | ---: |
| Requests | 1,605,568 | 1,564,182 |
| Failed requests | 13,495 | **42,156** |
| Error rate | 0.84% | **2.70%** |
| Median daily p95 | 264 ms | **1,102 ms** |

**Action** means both metrics crossed their [thresholds](backend/insights.js). **Watch** means one did. Each needs complete readings and a rise of at least 50%. That rise must also reach 0.5 percentage points for error rate or 100 ms for latency.

The file gives one p95 per service per day. A true weekly p95 would require the underlying response times.

</details>

<details>
<summary><strong>Did the gateway really have zero failures on 19 October?</strong></summary>

We don’t know. Choose **web-gateway → Last 14 days** and hover over the striped slot. The entire day is missing. The dashed curve bridges the gap, but only recorded days count toward totals.

![A dashed curve and striped bar mark the missing gateway record on 19 October.](docs/missing-data.png)

[Cleaning](backend/data.js) kept **239 of 241 rows**. I dropped an exact duplicate and kept the lowercase `payments-api` entry when two records conflicted. I excluded two missing p95 readings and one negative cost while keeping their request counts.

</details>

## Run locally

From the project root with Node.js 22.12+ and npm, run

```sh
npm ci && npm run dev
```

Open [Meridian on port 5180](http://127.0.0.1:5180). The React dashboard calls Express on port 3002. It reads [the JSON file](data/service-usage.json) directly.

- `npm test` checks data cleaning, alerts, filters and API responses.
- `npm run build && npm start` serves the dashboard and API together on port 3002 or the host’s `PORT`. Stop the dev server first if it’s using 3002.

## What I’d improve next

- Give each service its own latency budget. A gateway and a reporting job have different deadlines.
- Mark deployments on the timeline so the Search team can check what shipped around 20 October.
