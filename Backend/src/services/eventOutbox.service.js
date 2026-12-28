import Event from "../models/event.model.js";
import Delivery from "../models/delivery.model.js";
import Endpoint from "../models/webhookEndpoint.model.js";

export async function expandEvents() {
  const events = await Event.find({ pendingDelivery: true })
    .sort({ _id: 1 })
    .select("project createdAt type")
    .limit(50)
    .lean();
  for (const event of events) {
    const endpoints = Endpoint.find({
      project: event.project,
      isActive: true,
      subscribedEvents: event.type,
      createdAt: { $lte: event.createdAt },
    })
      .select("_id")
      .lean()
      .cursor();
    for await (const endpoint of endpoints) {
      await Delivery.updateOne(
        { event: event._id, endpoint: endpoint._id },
        { $setOnInsert: { project: event.project } },
        { upsert: true, setDefaultsOnInsert: true },
      );
    }
    await Event.updateOne(
      { _id: event._id },
      { $unset: { pendingDelivery: 1 } },
    );
  }
}
