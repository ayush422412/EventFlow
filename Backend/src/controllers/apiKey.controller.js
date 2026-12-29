import {
  createApiKey,
  getProjectApiKeys,
  revokeApiKey} from "../services/apiKey.service.js"

// Generate API key
export const createApiKeyController = async (req, res, next) => {
  try {
    const { name, expiresAt, eventTypes, rotateId } = req.body;
    const { projectId } = req.params;

    const result = await createApiKey({
      name, expiresAt, eventTypes, rotateId,
      projectId,
      userId: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "API key generated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Get project API keys
export const getProjectApiKeysController = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    const apiKeys = await getProjectApiKeys({
      projectId,
      userId: req.user._id,
    });

    return res.status(200).json({
      success: true,
      data: apiKeys,
    });
  } catch (error) {
    next(error);
  }
};

// Revoke API key
export const revokeApiKeyController = async (req, res, next) => {
  try {
    const { projectId, apiKeyId } = req.params;

    const apiKey = await revokeApiKey({
      apiKeyId,
      projectId,
      userId: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: "API key revoked successfully",
      data: apiKey,
    });
  } catch (error) {
    next(error);
  }
};