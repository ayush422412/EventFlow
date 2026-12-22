import express from "express";

import {
  createApiKeyController,
  getProjectApiKeysController,
  revokeApiKeyController,
} from "../controllers/apiKey.controller.js";

import protect from "../middlewares/auth.middleware.js";

const router = express.Router();

// All API key management routes require authentication
router.use(protect);

// Generate API key
router.post(
  "/projects/:projectId/api-keys",
  createApiKeyController
);

// Get all API keys for a project
router.get(
  "/projects/:projectId/api-keys",
  getProjectApiKeysController
);

// Revoke API key
router.delete(
  "/projects/:projectId/api-keys/:apiKeyId",
  revokeApiKeyController
);

export default router;