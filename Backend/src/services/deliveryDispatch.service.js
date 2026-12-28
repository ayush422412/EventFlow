import Project from "../models/project.model.js";
import Event from "../models/event.model.js";
import Endpoint from "../models/webhookEndpoint.model.js";
import { unseal } from "../utils/webhookSecret.util.js";
import { signDelivery } from "../utils/deliverySignature.util.js";
import { UnsafeTarget, sendWebhook } from "./webhookTransport.service.js";

export async function dispatch(delivery, send = sendWebhook) {
  const project = await Project.findById(delivery.project).select("owner");
  if (!project) return { outcome: "removed" };
  const [event, endpoint] = await Promise.all([
    Event.findOne({ _id: delivery.event, project: project._id }),
    Endpoint.findOne({
      _id: delivery.endpoint,
      project: project._id,
      owner: project.owner,
      isActive: true,
    }).select("+signingSecret"),
  ]);
  if (!event || !endpoint) return { outcome: "inactive" };
  if (!endpoint.subscribedEvents?.includes(event.type)) return { outcome: "inactive" };
  // Do not replay old payloads to a URL edited after ingestion.
  if (endpoint.updatedAt > event.createdAt) return { outcome: "changed" };
  let secret;
  try {
    secret = unseal(endpoint.signingSecret, endpoint._id);
  } catch {
    return { outcome: "key_error" };
  }
  try {
    const status = await send(
      endpoint.url,
      signDelivery(event, delivery._id, secret),
    );
    return {
      status,
      outcome: status >= 200 && status < 300 ? "success" : "http_error",
    };
  } catch (error) {
    if (error instanceof UnsafeTarget) return { outcome: "blocked" };
    return {
      outcome:
        error.name === "AbortError" || error.name === "TimeoutError"
          ? "timeout"
          : "network_error",
    };
  }
}
