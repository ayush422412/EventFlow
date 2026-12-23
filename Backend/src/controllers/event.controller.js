import { ingestEvent } from "../services/event.service.js";

export const ingestEventController = async (req, res, next) => {
  try {
    const { type, payload } = req.body;
    const data = await ingestEvent({ apiKey: req.apiKey, project: req.project, type, payload });
    return res.status(201).json({ success: true, message: "Event recorded", data });
  } catch (error) {
    next(error);
  }
};
