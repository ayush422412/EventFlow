import { z } from "zod";
import ApiError from "../utils/apiError.util.js";
import { eventSchema } from "../validators/event.validator.js";
import crypto from "crypto";

import ApiKey from "../models/apiKey.model.js";
import Project from "../models/project.model.js";

// Generate a secure random API key
const generateApiKey = (environment) => {
  const randomSecret = crypto.randomBytes(32).toString("hex");

  return (environment === "Production" ? "ef_live_" : "ef_test_") + randomSecret;
};

// Hash the API key using SHA-256
const hashApiKey = (key) => {
  return crypto.createHash("sha256").update(key).digest("hex");
};

// Create a new API key
export const createApiKey = async ({
  name, expiresAt, eventTypes = [], rotateId,
  projectId,
  userId,
}) => {
  // Check whether the project belongs to the user
  const project = await Project.findOne({
    _id: projectId,
    owner: userId,
  });

  if (!project) {
    throw new Error("Project not found or unauthorized");
  }

  const valid = z.object({
    name:z.string().trim().min(1).max(100),
    expiresAt:z.iso.datetime().refine(d=>Date.parse(d)>Date.now()).optional(),
    eventTypes:z.array(eventSchema.shape.type), rotateId:z.string().regex(/^[a-f0-9]{24}$/i).optional()
  }).safeParse({name,expiresAt,eventTypes,rotateId});
  if (!valid.success) throw new ApiError(400,"Check key name, event permissions and future expiry");
  const environment = project.environment || "Production";
  // Generate original API key
  const plainKey = generateApiKey(environment);

  // Hash the key before storing it
  const keyHash = hashApiKey(plainKey);

  // Store API key information in MongoDB
  const fields = {name, environment, expiresAt:expiresAt || null, eventTypes:valid.data.eventTypes,
    keyHash, keyPrefix:plainKey.substring(0,16),project:projectId,owner:userId};
  const apiKey = rotateId ? await ApiKey.findOneAndUpdate(
    {_id:rotateId,project:projectId,owner:userId,revokedAt:null},
    {$set:{...fields,lastUsedAt:null}},{returnDocument:"after",runValidators:true}
  ) : await ApiKey.create(fields);
  if (!apiKey) throw new ApiError(404,"Active key not found");

  // Return original key only during creation
  return {
    apiKey: {
      id: apiKey._id,
      name: apiKey.name,
      keyPrefix: apiKey.keyPrefix,
      project: apiKey.project,
      createdAt: apiKey.createdAt,
    },
    plainKey,
  };
};




// Get all API keys for a project
export const getProjectApiKeys = async ({ projectId, userId }) => {
  const project = await Project.findOne({
    _id: projectId,
    owner: userId,
  });

  if (!project) {
    throw new Error("Project not found or unauthorized");
  }

  const apiKeys = await ApiKey.find({
    project: projectId,
    owner: userId,
  }).select("-keyHash");

  return apiKeys;
};

// Revoke an API key
export const revokeApiKey = async ({
  apiKeyId,
  projectId,
  userId,
}) => {
  const apiKey = await ApiKey.findOne({
    _id: apiKeyId,
    project: projectId,
    owner: userId,
    revokedAt: null,
  });

  if (!apiKey) {
    throw new Error("API key not found or already revoked");
  }

  apiKey.revokedAt = new Date();

  await apiKey.save();

  return apiKey;
};



