import Event from "../models/event.model.js";
import ApiError from "../utils/apiError.util.js";
import { getSingleProjectService } from "./project.service.js";

export async function listEvents({ projectId, userId, before, limit }) {
  await getSingleProjectService(projectId, userId);
  const filter = { project: projectId };
  if (before) filter._id = { $lt: before };
  const events = await Event.find(filter)
    .select("_id type createdAt")
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean();
  const items = events.slice(0, limit);
  return { items, nextCursor: events.length > limit ? items.at(-1)._id : null };
}

export async function getEvent({ projectId, userId, eventId }) {
  await getSingleProjectService(projectId, userId);
  const event = await Event.findOne({ _id: eventId, project: projectId })
    .select("_id type payload createdAt")
    .lean();
  if (!event) throw new ApiError(404, "Event not found");
  return event;
}
