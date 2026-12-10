import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';
const API_PATH = __ENV.API_PATH || '/api/restaurants';
const VUS = Number(__ENV.VUS || 1);
const DURATION = __ENV.DURATION || '60s';
const THINK_TIME = Number(__ENV.THINK_TIME || 1);

if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE_URL)) {
  throw new Error('Starter supports local HTTP targets only.');
}
if (!Number.isInteger(VUS) || VUS < 1 || VUS > 20) {
  throw new Error('VUS must be between 1 and 20.');
}

export const options = {
  vus: VUS,
  duration: DURATION,
  maxRedirects: 0,
  thresholds: {
    http_req_duration: ['p(95)<1500'],
    http_req_failed: [
      'rate<0.01',
      { threshold: 'rate<0.10', abortOnFail: true, delayAbortEval: '15s' }
    ],
    checks: ['rate>0.99']
  },
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)']
};

export default function () {
  const response = http.get(`${BASE_URL}${API_PATH}`, { timeout: '5s' });

  check(response, {
    'HTTP status is 200': (r) => r.status === 200,
    'Response is not empty': (r) => !!r.body && r.body.length > 0,
    'Valid CraveMatch JSON response': (r) => {
      try {
        const data = r.json();
        return data !== null && typeof data === 'object';
      } catch {
        return false;
      }
    }
  });

  sleep(THINK_TIME);
}
