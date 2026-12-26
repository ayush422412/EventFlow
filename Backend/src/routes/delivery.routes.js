import { replay } from "../services/replay.js";
import express from "express";
import { z } from "zod";
import Delivery from "../models/delivery.model.js";
import protect from "../middlewares/auth.middleware.js";
import { getSingleProjectService } from "../services/project.service.js";
import ApiError from "../utils/apiError.util.js";

const router = express.Router({ mergeParams: true });
const id = z.string().regex(/^[a-f0-9]{24}$/i);
const filters = z.strictObject({
  before: id.optional(),
  event: id.optional(),
  state: z.enum(Delivery.schema.path("state").enumValues).optional(),
});

router.use(protect, async (req, res, next) => {
  if (!id.safeParse(req.params.projectId).success) throw new ApiError(400, "Invalid project ID");
  req.project = await getSingleProjectService(req.params.projectId, req.user._id);
  res.set("Cache-Control", "no-store");
  next();
});

router.get("/", async (req, res) => {
  const parsed = filters.safeParse(req.query);
  if (!parsed.success) throw new ApiError(400, "Invalid delivery filters");
  const { before, ...match } = parsed.data;
  if (before) match._id = { $lt: before };
  const rows = await Delivery.find({ project: req.project._id, ...match })
    .select("event endpoint state attempts history createdAt updatedAt due")
    .sort({ _id: -1 }).limit(26).lean();
  const items = rows.slice(0, 25);
  res.json({ success: true, data: { items, nextCursor: rows.length > 25 ? items.at(-1)._id : null } });
});

router.post("/:deliveryId/retry", async (req, res) => {
  const { deliveryId } = req.params;
  if (!id.safeParse(deliveryId).success) throw new ApiError(400, "Invalid delivery ID");
  const data = await replay(req.project._id, deliveryId);
  res.status(202).json({ success: true, data });
});

export default router;
