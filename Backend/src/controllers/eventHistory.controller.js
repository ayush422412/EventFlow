import { z } from "zod";
import { listEvents, getEvent } from "../services/eventHistory.service.js";
import ApiError from "../utils/apiError.util.js";

const id = z.string().regex(/^[a-f\d]{24}$/i);
const page = z.strictObject({
  before: id.optional(),
  limit: z.string().regex(/^(?:[1-9]\d?|100)$/).transform(Number).default(20),
});

export async function listEventsController(req, res, next) {
  try {
    const { projectId } = req.params;
    const query = page.safeParse(req.query);
    if (!id.safeParse(projectId).success || !query.success) {
      throw new ApiError(400, "Invalid project ID, cursor or limit (1-100)");
    }
    const data = await listEvents({ projectId, userId: req.user._id, ...query.data });
    return res.set("Cache-Control", "no-store").json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getEventController(req, res, next) {
  try {
    const { projectId, eventId } = req.params;
    if (!id.safeParse(projectId).success || !id.safeParse(eventId).success) {
      throw new ApiError(400, "Invalid project or event ID");
    }
    const data = await getEvent({ projectId, eventId, userId: req.user._id });
    return res.set("Cache-Control", "no-store").json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
