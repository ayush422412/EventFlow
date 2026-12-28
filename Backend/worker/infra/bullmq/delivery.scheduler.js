import Delivery from "../../../src/models/delivery.model.js";
import { runnable } from "../../../src/services/deliveryProcessing.service.js";

// Redis holds identifiers only. Refill lost jobs from MongoDB after an outage.
export async function enqueueDue(queue) {
  const rows = await Delivery.find({ state: { $in: runnable }, due: { $lte: new Date() } })
    .sort({ due: 1, _id: 1 }).select("generation attempts").limit(100).lean();
  if (!rows.length) return;
  await queue.addBulk(rows.map(({ _id, generation, attempts }) => ({
    name: "deliver",
    data: { id: String(_id), generation, attempts },
    opts: {
      jobId: [_id, generation, attempts].join("-"),
      removeOnComplete: true, removeOnFail: true,
    },
  })));
}
