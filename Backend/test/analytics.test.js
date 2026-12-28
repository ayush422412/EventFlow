import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import app from "../src/app.js";
import { summarize, analytics } from "../src/services/deliveryAnalytics.service.js";
import Delivery from "../src/models/delivery.model.js";
import Event from "../src/models/event.model.js";

test("success excludes pending and skipped records", () => {
  assert.equal(summarize([]).successRate, null);
  const stats = summarize([{ _id: "pending", count: 10 }, { _id: "delivered", count: 2 },
    { _id: "dead", count: 1 }, { _id: "skipped", count: 3 }]);
  assert.equal(stats.inFlight, 10);
  assert.equal(stats.successRate, 66.7);
});

test("project reports fill missing days across a UTC year boundary", async t => {
  for (const model of [Delivery, Event]) {
    t.mock.method(model, "aggregate", async ([stage]) => {
      assert.equal(stage.$match.project, "p");
      assert.equal(stage.$match.createdAt.$gte.toISOString(), "2025-12-26T00:00:00.000Z");
      return model === Event ? [{ _id: "2026-01-01", count: 3 }] : [];
    });
  }
  t.mock.method(Event, "countDocuments", async () => 1);
  const report = await analytics("p", 7, new Date("2026-01-01T10:00:00Z"));
  assert.deepEqual(report.series.map(r => r.count), [0,0,0,0,0,0,3]);
  assert.equal(report.events, 3);
});

test("anonymous requests cannot read or replay deliveries", async t => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port + "/api/v1/projects/123/deliveries";
  for (const path of ["", "/analytics", "/abc/retry"]) {
    const response = await fetch(base + path, { method: path.includes("retry") ? "POST" : "GET" });
    assert.equal(response.status, 401);
  }
});
