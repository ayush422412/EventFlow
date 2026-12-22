import { z } from "zod";

// The JSON parser limits bytes. Bound nesting before Mongoose traverses Mixed data.
function validPayload(payload) {
  const pending = [[payload, 1]];
  while (pending.length) {
    const [value, depth] = pending.pop();
    if (depth > 32) return false;
    for (const [key, child] of Object.entries(value)) {
      if (!key || key.includes("\0") || key.startsWith("$") || key.includes(".") ||
          ["__proto__", "constructor", "prototype"].includes(key)) return false;
      if (typeof child === "number" && !Number.isFinite(child)) return false;
      if (child && typeof child === "object") pending.push([child, depth + 1]);
    }
  }
  return true;
}

export const eventSchema = z.strictObject({
  type: z.string().trim().max(100).regex(
    /^[a-zA-Z0-9][a-zA-Z0-9_.:-]*$/,
    "Provide a valid event type, for example payment.completed"
  ),
  payload: z.custom(
    (value) => value !== null && typeof value === "object" && !Array.isArray(value) && validPayload(value),
    "Provide a JSON object with supported keys and at most 32 levels"
  ),
}, { error: "Expected only type and payload" });
