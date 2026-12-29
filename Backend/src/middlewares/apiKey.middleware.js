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

    if (!storedApiKey || (storedApiKey.expiresAt && storedApiKey.expiresAt <= new Date())) {
      return res.status(401).json({
        success: false,
        message: "Invalid or revoked API key",
      });
    }

    if (storedApiKey.eventTypes?.length && !storedApiKey.eventTypes.includes((typeof req.body?.type==="string"?req.body.type.trim():""))) {
      return res.status(403).json({ success:false, message:"Event type outside this key's permissions" });
    }
    if (storedApiKey.environment && storedApiKey.project &&
        storedApiKey.environment !== (storedApiKey.project.environment || "Production")) {
      return res.status(403).json({ success:false, message:"Key environment differs from project" });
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