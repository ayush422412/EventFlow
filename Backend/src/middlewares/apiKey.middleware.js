import crypto from "crypto";
import ApiKey from "../models/apiKey.model.js";

export const validateApiKey = async (req, res, next) => {
  try {
    // Extract API key from request header
    const apiKey = req.headers["x-api-key"];

    if (!apiKey) {
      return res.status(401).json({
        success: false,
        message: "API key is required",
      });
    }

    // Hash the received API key
    const keyHash = crypto
      .createHash("sha256")
      .update(apiKey)
      .digest("hex");

    // Find matching API key in database
    const storedApiKey = await ApiKey.findOne({
      keyHash,
      revokedAt: null,
    })
      .select("+keyHash")
      .populate("project");

    if (!storedApiKey) {
      return res.status(401).json({
        success: false,
        message: "Invalid or revoked API key",
      });
    }

    // Attach API key and project information to request
    req.apiKey = storedApiKey;
    req.project = storedApiKey.project;

    // Update last used timestamp
    await ApiKey.updateOne(
      { _id: storedApiKey._id },
      { $set: { lastUsedAt: new Date() } }
    );

    next();
  } catch (error) {
    next(error);
  }
};