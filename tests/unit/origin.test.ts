import { expect, test } from "vitest";
import { requestOriginAllowed } from "@/lib/http/same-origin";

test("allows a browser request whose origin matches the host", () => {
  const request = new Request("http://localhost:3000/api/uploads", {
    method: "POST",
    headers: { origin: "http://localhost:3000", host: "localhost:3000" },
  });
  expect(requestOriginAllowed(request)).toBe(true);
});

test("rejects a missing or foreign origin", () => {
  const missing = new Request("http://localhost:3000/api/uploads", { method: "POST" });
  const foreign = new Request("http://localhost:3000/api/uploads", {
    method: "POST",
    headers: { origin: "https://evil.example", host: "localhost:3000" },
  });
  expect(requestOriginAllowed(missing)).toBe(false);
  expect(requestOriginAllowed(foreign)).toBe(false);
});
