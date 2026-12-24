import mongoose from "mongoose";

const reference = ref => ({ type: mongoose.Schema.Types.ObjectId, ref, required: true });
const schema = new mongoose.Schema({
  project: reference("Project"),
  event: reference("Event"),
  endpoint: reference("WebhookEndpoint"),
  state: {
    type: String, default: "pending",
    enum: ["pending", "running", "retrying", "delivered", "dead", "skipped"],
  },
  attempts: { type: Number, default: 0 },
  generation: { type: Number, default: 0 },
  due: { type: Date, default: Date.now },
  lease: { type: String, select: false },
  history: [{
    _id: false, at: Date, durationMs: Number, status: Number, outcome: String,
  }],
}, { timestamps: true, versionKey: false });

schema.index({ event: 1, endpoint: 1 }, { unique: true });
schema.index({ project: 1, _id: -1 });
schema.index({ project: 1, createdAt: -1 });
schema.index({ state: 1, due: 1 });

export default mongoose.model("Delivery", schema);
