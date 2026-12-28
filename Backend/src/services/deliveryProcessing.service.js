import { randomUUID } from "node:crypto";
import Delivery from "../models/delivery.model.js";
import { dispatch } from "./deliveryDispatch.service.js";
import { nextState, maxAttempts } from "../utils/retryPolicy.util.js";

export const runnable = ["pending", "retrying", "running"];

export async function processDelivery({ id, generation, attempts }, send = dispatch) {
  const lease = randomUUID();
  const now = Date.now();
  const filter = {
    _id: id, generation, attempts, state: { $in: runnable }, due: { $lte: new Date(now) },
  };
  if (attempts >= maxAttempts) {
    await Delivery.updateOne(filter, { $set: { state: "dead", due: null }, $unset: { lease: 1 } });
    return;
  }
  const job = await Delivery.findOneAndUpdate(filter, {
    $set: { lease, state: "running", due: new Date(now + 60000) },
    $inc: { attempts: 1 },
  }, { returnDocument: "after" });
  if (!job) return;
  // An unexpected database failure leaves a recoverable lease.
  const result = await send(job);
  const record = { ...result, at: new Date(now), durationMs: Date.now() - now };
  await Delivery.updateOne({ _id: id, lease, generation }, {
    $set: nextState(result, job.attempts),
    $unset: { lease: 1 },
    $push: { history: { $each: [record], $slice: -25 } },
  });
}
