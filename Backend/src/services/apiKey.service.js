import crypto from "crypto";

import ApiKey from "../models/apiKey.model.js";
import Project from "../models/project.model.js";

// Generate a secure random API key
const generateApiKey = () => {
  const randomSecret = crypto.randomBytes(32).toString("hex");

  return `ef_live_${randomSecret}`;
};

// Hash the API key using SHA-256
const hashApiKey = (key) => {
  return crypto.createHash("sha256").update(key).digest("hex");
};

// Create a new API key
export const createApiKey = async ({
  name,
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

  // Generate original API key
  const plainKey = generateApiKey();

  // Hash the key before storing it
  const keyHash = hashApiKey(plainKey);

  // Store API key information in MongoDB
  const apiKey = await ApiKey.create({
    name,
    keyHash,
    keyPrefix: plainKey.substring(0, 16),
    project: projectId,
    owner: userId,
  });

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



