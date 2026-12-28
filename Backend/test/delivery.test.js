import test from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { resolveTarget, UnsafeTarget } from "../src/services/webhookTransport.service.js";
import { unseal, seal } from "../src/utils/webhookSecret.util.js";
import { signDelivery } from "../src/utils/deliverySignature.util.js";

test("secrets are authenticated and bound to one endpoint", () => {
  process.env.WEBHOOK_ENCRYPTION_KEY = randomBytes(32).toString("hex");
  const sealed = seal("secret", "a");
  assert.equal(unseal(sealed, "a"), "secret");
  assert.throws(() => unseal(sealed, "b"));
  assert.throws(() => unseal("plaintext", "a"));
});

test("signature covers timestamp, delivery ID and exact UTF-8 body", () => {
  const { headers, body } = signDelivery({ payload: { unit: "₹" } }, "abc", "test", 12000);
  assert.equal(headers["content-length"], Buffer.byteLength(body));
  assert.equal(headers["x-eventflow-signature"],
    "v1=" + createHmac("sha256", "test").update("12.abc." + body).digest("hex"));
});

test("refuse redirects to untrusted protocols, ports and non-public addresses", async () => {
  const publicDns = async () => [{ address: "8.8.8.8" }];
  for (const url of ["http://example.org", "https://[::1]", "https://example.org:8443", "https://x@y.com"]) {
    await assert.rejects(resolveTarget(url, publicDns), UnsafeTarget);
  }
  for (const address of ["10.0.0.1","127.0.0.1","169.254.169.254","192.168.1.2","100.64.1.1","::1"]) {
    await assert.rejects(resolveTarget("https://example.org", async () => [...await publicDns(), { address }]), UnsafeTarget);
  }
  assert.equal((await resolveTarget("https://example.org", publicDns)).address, "8.8.8.8");
});
