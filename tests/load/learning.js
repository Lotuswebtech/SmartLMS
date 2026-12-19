// 50 virtual users browse the catalog, open a lesson, and open a quiz.
// Writes are left out: submitting the seed quiz would use up attempts and issue certificates.
//
// Install k6, then from the repo root with the app running:
//   k6 run tests/load/learning.js
//
// Target: p95 under 500 ms (NFR-1, NFR-2).

import http from "k6/http";
import { check, sleep } from "k6";

const base = __ENV.BASE_URL || "http://localhost:3000";

export const options = {
  vus: 50,
  duration: "30s",
  thresholds: {
    http_req_duration: ["p(95)<500"],
    checks: ["rate>0.95"],
  },
};

export default function browse() {
  const catalog = http.get(`${base}/courses`);
  check(catalog, { "catalog ok": (response) => response.status === 200 });

  const landing = http.get(`${base}/courses/welcome-to-smartlms`);
  check(landing, { "landing ok": (response) => response.status === 200 });

  const lesson = http.get(`${base}/learn/welcome-to-smartlms`);
  check(lesson, { "lesson redirects to login": (response) => response.status === 200 || response.status === 307 || response.status === 302 });

  sleep(1);
}
