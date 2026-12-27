import mongoose from "mongoose";

const eventSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
  apiKey: { type: mongoose.Schema.Types.ObjectId, ref: "ApiKey", required: true },
  type: { type: String, required: true, trim: true, maxlength: 100 },
  pendingDelivery: { type: Boolean, select: false },
  payload: { type: mongoose.Schema.Types.Mixed, required: true },
}, {
  timestamps: { createdAt: true, updatedAt: false },
  minimize: false,
  versionKey: false,
});

eventSchema.index({ pendingDelivery: 1, _id: 1 }, { partialFilterExpression: { pendingDelivery: true } });
eventSchema.index({ project: 1, createdAt: -1 });
eventSchema.index({ project: 1, _id: -1 });

export default mongoose.model("Event", eventSchema);
