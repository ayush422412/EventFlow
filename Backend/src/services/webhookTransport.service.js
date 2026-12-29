import { lookup } from "node:dns/promises";
import https from "node:https";
import { BlockList, isIPv4 } from "node:net";
import { isWebhookUrl } from "../validators/webhookEndpoint.validator.js";

const blocked = new BlockList();
for (const cidr of [
  "0.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10", "127.0.0.0/8", "169.254.0.0/16",
  "172.16.0.0/12", "192.0.0.0/24", "192.0.2.0/24", "192.88.99.0/24", "192.168.0.0/16",
  "198.18.0.0/15", "198.51.100.0/24", "203.0.113.0/24", "224.0.0.0/3", "168.63.129.16/32",
]) {
  const [host, prefix] = cidr.split("/");
  blocked.addSubnet(host, Number(prefix));
}

export class UnsafeTarget extends Error {}

export async function resolveTarget(value, resolve = lookup) {
  if (!isWebhookUrl(value)) throw new UnsafeTarget();
  const url = new URL(value);
  if (url.protocol !== "https:" || url.port || url.hostname.startsWith("[")) throw new UnsafeTarget();
  const records = await resolve(url.hostname, { family: 4, all: true });
  if (!records.length || records.some(r => !isIPv4(r.address) || blocked.check(r.address))) {
    throw new UnsafeTarget();
  }
  return { url, address: records[0].address };
}

export async function sendWebhook(value, { headers, body }, method = "POST") {
  const signal = AbortSignal.timeout(10000);
  const timeout = new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
  const { url, address } = await Promise.race([resolveTarget(value), timeout]);
  // Keep the original hostname for TLS and Host, but never resolve it again.
  return new Promise((resolve, reject) => {
    const request = https.request(url, {
      method, headers, signal, agent: false, family: 4,
      lookup: (_host, _options, done) => done(null, address, 4),
      maxHeaderSize: 16384, rejectUnauthorized: true,
    }, response => {
      resolve(response.statusCode);
      response.destroy();
    });
    request.on("error", reject);
    request.end(body);
  });
}
