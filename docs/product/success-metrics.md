# Product success metrics

Targets below are proposed initial beta gates, not measured performance or guarantees. Confirm on the release plan.

| Metric | Proposed target / measurement |
|---|---|
| Regulation correctness | 100% of independently verified supported golden cases pass; zero known critical false-permission defects at release |
| Source trace coverage | 100% of supported real decisions include source and dataset/freshness metadata |
| Update correctness | All corruption, stale-data, precedence and rollback acceptance tests pass; define source-specific freshness SLO before M4 release |
| Core task completion | At least 90% of beta usability participants independently complete area/species/date lookup and find source; record sample size |
| Local lookup latency | Proposed p95 under 1 second on defined supported devices using cached data; measure before release |
| Reliability | Proposed >=99.5% crash-free sessions in beta, with minimum sample and measurement window reported |
| Offline | Core cached lookup passes airplane-mode tests, including stale and unsupported states |
| Regression | Required CI checks and independent review pass for every merged change |
| Adoption | Track repeat lookup/favorite usage only after privacy review; establish baseline before setting growth goals |

Use aggregated, minimized telemetry with consent where required. Do not collect precise fishing spots by default. Track rule issue resolution and freshness incidents separately from engagement.
