import express from "express";
import { validateApiKey } from "../middlewares/apiKey.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import { eventSchema } from "../validators/event.validator.js";
import { ingestEventController } from "../controllers/event.controller.js";

const router = express.Router();

router.post("/", validateApiKey, validate(eventSchema), ingestEventController);

export default router;
