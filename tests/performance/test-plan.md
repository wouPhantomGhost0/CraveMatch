# CraveMatch Performance Test Plan

## 1. Objective & Scope
Evaluate the responsiveness, concurrency handling, stability, and recovery behavior of the CraveMatch backend REST API (`http://localhost:5000`) using Grafana k6 (`v0.55.0`).

- **Target Endpoint:** `GET /api/restaurants` (core restaurant discovery & aggregation route)
- **Environment:** Local Windows MERN Stack (Node.js v24.15.0, Express, MongoDB, React)
- **Tooling:** Grafana k6 v0.55.0

## 2. Performance Acceptance Criteria (Thresholds)
- **95th Percentile Response Time (`p95`):** `< 1500 ms`
- **HTTP Error Rate (`http_req_failed`):** `< 1.00%`
- **Functional Check Pass Rate:** `> 99.00%` (HTTP 200, non-empty payload, valid JSON array)

## 3. Test Scenarios & Workload Profile
| Scenario | Virtual Users (VUs) | Duration | Think Time | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Baseline Test** | 1 VU | 30s | 1s | Establish single-user latency benchmark |
| **Load Test** | 10 VUs | 60s | 1s | Validate normal concurrent group usage |
| **Stress Test** | 20 VUs | 60s | 1s | Identify tail latency and external API bottlenecks |
| **Recovery Test** | 1 VU | 15s | 1s | Confirm stability immediately after peak stress |
| **Optimization Retest** | 20 VUs | 60s | 1s | Verify TTL caching, request coalescing & startup pre-warm |

## 4. Test Execution & Artifacts
- **Test Script:** `tests/performance/performance-test.js`
- **Raw Outputs:** `tests/performance/results/*.txt`
- **Summary Metrics:** `tests/performance/results/performance-summary.csv`
- **Evidence:** `tests/performance/evidence/screenshots/` and `tests/performance/evidence/graphs/`
