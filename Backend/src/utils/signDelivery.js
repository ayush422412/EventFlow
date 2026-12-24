import { createHmac } from "node:crypto";

export function signDelivery(event, deliveryId, secret, now = Date.now()) {
  const body = JSON.stringify({
    id: event._id, type: event.type, createdAt: event.createdAt, payload: event.payload,
  });
  const timestamp = String(Math.floor(now / 1000));
  const signature = createHmac("sha256", secret)
    .update(timestamp + "." + deliveryId + "." + body).digest("hex");
  return {
    body,
    headers: {
      "content-type": "application/json",
      "content-length": Buffer.byteLength(body),
      "x-eventflow-id": String(deliveryId),
      "x-eventflow-timestamp": timestamp,
      "x-eventflow-signature": "v1=" + signature,
    },
  };
}
