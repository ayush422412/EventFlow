import mongoose from "mongoose";
import ApiError from "../utils/apiError.util.js";
import validate from "./validate.middleware.js";
import { statusSchema } from "../validators/webhookEndpoint.validator.js";

export function validateProjectId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.projectId)) {
    return next(new ApiError(400, "Invalid project ID"));
  }
  next();
}

export function validateEndpointId(req, res, next, endpointId) {
  if (!mongoose.isObjectIdOrHexString(endpointId)) {
    return next(new ApiError(400, "Invalid webhook endpoint ID"));
  }
  next();
}

const validateStatusBody = validate(statusSchema);

export function validateStatus(req, res, next) {
  // Preserve the original toggle only for requests with no payload.
  if (!req.headers["transfer-encoding"] && !Number(req.headers["content-length"])) {
    return next();
  }
  if (!req.is("application/json")) {
    return next(new ApiError(415, "Status changes require application/json"));
  }
  return validateStatusBody(req, res, next);
}
