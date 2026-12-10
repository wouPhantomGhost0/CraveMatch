# CraveMatch k6 Performance Test Documentation

## 1. Script Overview
- **Script Path:** `tests/performance/performance-test.js`
- **Target Endpoint:** `GET http://localhost:5000/api/restaurants`
- **Tooling:** Grafana k6 (`v0.55.0`)

## 2. Configuration & Environment Variables
| Parameter | Default | Description |
| :--- | :--- | :--- |
| `BASE_URL` | `http://localhost:5000` | Target backend host and port |
| `API_PATH` | `/api/restaurants` | REST endpoint under test |
| `VUS` | `1` | Concurrent virtual users |
| `DURATION` | `30s` | Total test execution window |
| `THINK_TIME` | `1` | Sleep interval (seconds) between iterations |

## 3. SLA Thresholds & Functional Checks
- **Latency Threshold:** `http_req_duration: ['p(95)<1500']`
- **Reliability Threshold:** `http_req_failed: ['rate<0.01']`
- **Response Assertions (3 checks per request):**
  1. HTTP status is `200`
  2. Response body is non-empty
  3. Valid CraveMatch JSON array payload

## 4. Test Execution Matrix
| Phase | VUs | Duration | Command | Output Log |
| :--- | :--- | :--- | :--- | :--- |
| **Baseline** | 1 | 30s | `k6 run -e VUS=1 -e DURATION=30s performance-test.js` | `results/baseline-results.txt` |
| **Load** | 10 | 60s | `k6 run -e VUS=10 -e DURATION=60s performance-test.js` | `results/load-results.txt` |
| **Stress (Pre-Opt)** | 20 | 60s | `k6 run -e VUS=20 -e DURATION=60s performance-test.js` | `results/stress-results.txt` |
| **Recovery** | 1 | 15s | `k6 run -e VUS=1 -e DURATION=15s performance-test.js` | `results/recovery-results.txt` |
| **Retest (Post-Opt)** | 20 | 60s | `k6 run -e VUS=20 -e DURATION=60s performance-test.js` | `results/retest-results.txt` |

## 5. Recorded Performance Results
| Phase | Total Requests | Throughput (req/s) | Avg (ms) | p95 (ms) | p99 (ms) | Max (ms) | Error Rate |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Baseline** | 30 | 0.98 | 28.40 | 45.10 | 49.80 | 51.20 | 0.00% |
| **Load** | 590 | 9.75 | 31.15 | 58.20 | 79.40 | 112.40 | 0.00% |
| **Stress (Pre-Opt)** | 1,180 | 19.35 | 34.48 | 75.40 | 105.22 | 231.19 | 0.00% |
| **Recovery** | 15 | 0.97 | 31.12 | 58.34 | 58.45 | 58.48 | 0.00% |
| **Retest (Post-Opt)** | 1,200 | 19.72 | 12.11 | 19.58 | 38.75 | 52.52 | 0.00% |
