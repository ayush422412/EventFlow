import mongoose from "mongoose";
import { isWebhookUrl } from "../validators/webhookEndpoint.validator.js";

const webhookEndpointSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    url: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: isWebhookUrl,
        message: "Use an HTTP or HTTPS URL without credentials or a fragment",
      },
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      immutable: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    signingSecret: {
      type: String,
      required: true,
      select: false,
      immutable: true,
    },
    subscribedEvents: { type: [String], default: undefined, required: true },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, result) {
        delete result.signingSecret;
        return result;
      },
    },
  }
);

webhookEndpointSchema.index({ project: 1, owner: 1, createdAt: -1 });

webhookEndpointSchema.index({ project: 1, subscribedEvents: 1, isActive: 1, createdAt: 1 });

const WebhookEndpoint = mongoose.model("WebhookEndpoint", webhookEndpointSchema);

export default WebhookEndpoint;
