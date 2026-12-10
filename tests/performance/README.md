# CraveMatch Performance Test Suite (k6)

## 1. Overview
Automated load, stress, recovery, and post-optimization performance tests targeting the CraveMatch backend REST API (`GET /api/restaurants`) using **Grafana k6 (v0.55.0)**.

- **Target URL:** `http://localhost:5000/api/restaurants`
- **Test Script:** `tests/performance/performance-test.js`
- **SLA Thresholds:** `p(95) < 1500 ms` | `http_req_failed < 1.00%` | Functional checks `> 99.00%`

## 2. Environment Variables
| Variable | Default | Description |
| :--- | :--- | :--- |
| `BASE_URL` | `http://localhost:5000` | Backend server base URL |
| `API_PATH` | `/api/restaurants` | Target endpoint path |
| `VUS` | `1` | Number of concurrent virtual users |
| `DURATION` | `30s` | Total test execution duration |
| `THINK_TIME` | `1` | Pause in seconds between requests per VU |

## 3. Execution Commands (PowerShell)
```powershell
k6 run -e VUS=1 -e DURATION=30s performance-test.js 2>&1 | Tee-Object results\baseline-results.txt
k6 run -e VUS=10 -e DURATION=60s performance-test.js 2>&1 | Tee-Object results\load-results.txt
k6 run -e VUS=20 -e DURATION=60s performance-test.js 2>&1 | Tee-Object results\stress-results.txt
k6 run -e VUS=1 -e DURATION=15s performance-test.js 2>&1 | Tee-Object results\recovery-results.txt
k6 run -e VUS=20 -e DURATION=60s performance-test.js 2>&1 | Tee-Object results\retest-results.txt
```

## 4. Artifacts & Evidence
- `test-plan.md` - Test scope, workload profiles, and acceptance criteria
- `results/*.txt` - Raw k6 terminal outputs for each phase
- `results/performance-summary.csv` - Consolidated metrics across all 5 runs
- `evidence/screenshots/` - Terminal screenshots of k6 runs
- `evidence/graphs/` - Latency and throughput comparison charts
- `../../docs/performance-analysis.md` - Full bottleneck analysis and optimization report
