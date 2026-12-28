import test from "node:test";
import assert from "node:assert/strict";
import Delivery from "../src/models/delivery.model.js";
import { nextState } from "../src/utils/retryPolicy.util.js";
import { processDelivery } from "../src/services/deliveryProcessing.service.js";
import { replay } from "../src/services/deliveryReplay.service.js";

test("retry only transient failures within the attempt budget", () => {
  for (const status of [408, 429, 503]) {
    assert.equal(+nextState({ status }, 3, 0).due, 20000);
    assert.equal(nextState({ status }, 5).state, "dead");
  }
  for (const status of [301, 400, 403, 404]) assert.equal(nextState({ status }, 1).state, "dead");
  assert.equal(nextState({ outcome: "inactive" }, 1).state, "skipped");
  assert.equal(nextState({ outcome: "timeout" }, 1).state, "retrying");
});

test("stale jobs cannot send or overwrite completed work", async t => {
  let claimed = false;
  let sends = 0;
  let token;
  t.mock.method(Delivery, "findOneAndUpdate", async (filter, change) => {
    assert.equal(filter.attempts, 0);
    if (claimed) return null;
    claimed = true;
    token = change.$set.lease;
    return { attempts: 1 };
  });
  t.mock.method(Delivery, "updateOne", async (filter, change) => {
    assert.equal(filter.lease, token);
    assert.equal(change.$set.state, "delivered");
  });
  const run = () => processDelivery({ id: "x", generation: 0, attempts: 0 },
    async () => { sends++; return { outcome: "success", status: 204 }; });
  await Promise.all([run(), run()]);
  assert.equal(sends, 1);
});

test("retry requires a dead record in the specified project", async t => {
  t.mock.method(Delivery, "findOneAndUpdate", (filter, change) => {
    assert.deepEqual(filter, { project: "p", _id: "d", state: "dead" });
    assert.equal(change.$inc.generation, 1);
    return { select: () => null };
  });
  await assert.rejects(replay("p", "d"), { statusCode: 409 });
});
