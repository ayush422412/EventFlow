import express from "express";
import protect from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import { createSchema, updateSchema } from "../validators/webhookEndpoint.validator.js";
import {
  validateProjectId,
  validateEndpointId,
  validateStatus,
} from "../middlewares/webhookEndpoint.middleware.js";
import {
  createWebhookEndpointController,
  getProjectWebhookEndpointsController,
  updateWebhookEndpointController,
  toggleWebhookEndpointController,
  deleteWebhookEndpointController,
} from "../controllers/webhookEndpoint.controller.js";

const router = express.Router({ mergeParams: true });

router.use(protect, validateProjectId);
router.param("endpointId", validateEndpointId);

router.post("/", validate(createSchema), createWebhookEndpointController);
router.get("/", getProjectWebhookEndpointsController);
router.patch("/:endpointId", validate(updateSchema), updateWebhookEndpointController);
router.patch("/:endpointId/status", validateStatus, toggleWebhookEndpointController);
router.delete("/:endpointId", deleteWebhookEndpointController);

export default router;
