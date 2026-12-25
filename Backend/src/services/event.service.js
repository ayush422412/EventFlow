import Event from "../models/event.model.js";
import ApiError from "../utils/apiError.util.js";

export const ingestEvent = async ({ apiKey, project, type, payload }) => {
  // A key can outlive its project. Never accept a client-supplied project ID.
  if (!project || !project.owner.equals(apiKey.owner) || !project._id.equals(apiKey.project._id)) {
    throw new ApiError(401, "Invalid or revoked API key");
  }
  const event = await Event.create({
    project: project._id,
    apiKey: apiKey._id,
    pendingDelivery: true,
    type,
    payload,
  });
  return { _id: event._id, type: event.type, createdAt: event.createdAt };
};
