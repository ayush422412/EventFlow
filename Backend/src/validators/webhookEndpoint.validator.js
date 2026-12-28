import { eventSchema } from "./event.validator.js";
import { z } from "zod";

// Syntax only. Delivery must separately check resolved addresses and redirects.
export function isWebhookUrl(value) {
  if (!/^https?:\/\/[^/?#@\\]+(?:[/?]|$)/i.test(value)) return false;
  if (/[\s\\#\p{Cc}]|%(?![\da-f]{2})/iu.test(value)) return false;
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  if (url.username || url.password) return false;
  // URL already validates bracketed IPv6 literals.
  if (url.hostname.startsWith("[")) return true;
  const host = url.hostname.replace(/\.$/, "");
  return host.length <= 253 && host.split(".").every(
    (label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)
  );
}

const name = z.string({ error: "Endpoint name is required" }).trim()
  .min(1, "Endpoint name cannot be empty")
  .max(100, "Endpoint name cannot exceed 100 characters");
const url = z.string({ error: "Endpoint URL is required" }).trim()
  .refine(isWebhookUrl, "Use a valid HTTP or HTTPS URL without credentials or a fragment");

export const subscriptions = z.array(eventSchema.shape.type)
  .min(1, "Subscribe to at least one event type")
  .transform(types => [...new Set(types)]);

const bodyError = { error: "Invalid request body or unsupported fields" };
export const createSchema = z.strictObject({ name, url, subscribedEvents: subscriptions }, bodyError);
export const updateSchema = z.strictObject({
  name: name.optional(),
  url: url.optional(),
  subscribedEvents: subscriptions.optional(),
}, bodyError).refine(
  (data) => data.name !== undefined || data.url !== undefined || data.subscribedEvents !== undefined,
  "Provide a name, URL or event subscriptions to update"
);
export const statusSchema = z.strictObject({
  isActive: z.boolean({ error: "isActive must be a Boolean" }),
}, bodyError);
