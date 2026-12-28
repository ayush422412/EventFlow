import { subscriptions } from "../validators/webhookEndpoint.validator.js";
import { seal } from "../utils/webhookSecret.util.js";
import crypto from "node:crypto";
import mongoose from "mongoose";
import WebhookEndpoint from "../models/webhookEndpoint.model.js";
import ApiError from "../utils/apiError.util.js";
import { getSingleProjectService } from "./project.service.js";

async function projectFilter(projectId, userId) {
  if (!mongoose.isObjectIdOrHexString(projectId) || !mongoose.isObjectIdOrHexString(userId)) {
    throw new ApiError(400, "Invalid project or user ID");
  }

  await getSingleProjectService(projectId, userId);
  return { project: projectId, owner: userId };
}

async function endpointFilter({ projectId, userId, endpointId }) {
  const filter = await projectFilter(projectId, userId);
  if (!mongoose.isObjectIdOrHexString(endpointId)) {
    throw new ApiError(400, "Invalid webhook endpoint ID");
  }
  return { ...filter, _id: endpointId };
}

function requireEndpoint(endpoint) {
  if (!endpoint) throw new ApiError(404, "Webhook endpoint not found");
  return endpoint;
}

function endpointFields({ name, url, subscribedEvents }, partial = false) {
  const fields = {};
  if (!partial || name !== undefined) {
    if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
      throw new ApiError(400, "Endpoint name must be between 1 and 100 characters");
    }
    fields.name = name.trim();
  }
  if (!partial || url !== undefined) {
    if (typeof url !== "string" || !url.trim()) {
      throw new ApiError(400, "Endpoint URL is required");
    }
    fields.url = url.trim();
  }
  if (!partial || subscribedEvents !== undefined) {
    const result = subscriptions.safeParse(subscribedEvents);
    if (!result.success) throw new ApiError(400, "Provide valid event subscriptions");
    fields.subscribedEvents = result.data;
  }
  if (!Object.keys(fields).length) throw new ApiError(400, "Provide a name, URL or event subscriptions");
  return fields;
}

async function saveEndpoint(operation) {
  try {
    return requireEndpoint(await operation);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      throw new ApiError(400, "Invalid webhook endpoint data");
    }
    throw error;
  }
}

export const createWebhookEndpoint = async ({ projectId, userId, name, url, subscribedEvents }) => {
  const filter = await projectFilter(projectId, userId);
  const _id = new mongoose.Types.ObjectId();
  const signingSecret = "whsec_" + crypto.randomBytes(32).toString("hex");
  const endpoint = await saveEndpoint(WebhookEndpoint.create({
    ...filter,
    ...endpointFields({ name, url, subscribedEvents }),
    _id, signingSecret: seal(signingSecret, _id),
  }));

  // select: false applies to queries, not newly created documents.
  return { endpoint: endpoint.toObject({ useProjection: true }), signingSecret };
};

export const getProjectWebhookEndpoints = async ({ projectId, userId }) => {
  const filter = await projectFilter(projectId, userId);
  return WebhookEndpoint.find(filter).sort({ createdAt: -1 });
};

export const updateWebhookEndpoint = async (params) => {
  const filter = await endpointFilter(params);
  const fields = endpointFields(params, true);
  return saveEndpoint(WebhookEndpoint.findOneAndUpdate(
    filter,
    { $set: fields },
    { returnDocument: "after", runValidators: true }
  ));
};

export const toggleWebhookEndpoint = async (params) => {
  const filter = await endpointFilter(params);
  if (params.isActive !== undefined) {
    if (typeof params.isActive !== "boolean") {
      throw new ApiError(400, "isActive must be a Boolean");
    }
    return saveEndpoint(WebhookEndpoint.findOneAndUpdate(
      filter,
      { $set: { isActive: params.isActive } },
      { returnDocument: "after", runValidators: true }
    ));
  }
  // Invert the current database value atomically, even for simultaneous requests.
  return requireEndpoint(await WebhookEndpoint.findOneAndUpdate(
    filter,
    [{ $set: { isActive: { $not: ["$isActive"] } } }],
    { returnDocument: "after", updatePipeline: true }
  ));
};

export const deleteWebhookEndpoint = async (params) => {
  const filter = await endpointFilter(params);
  return requireEndpoint(await WebhookEndpoint.findOneAndDelete(filter));
};
