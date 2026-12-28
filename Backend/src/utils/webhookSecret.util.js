import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export function secretKey() {
  const key = process.env.WEBHOOK_ENCRYPTION_KEY;
  if (!/^[a-f0-9]{64}$/i.test(key ?? "")) throw new Error("Configure WEBHOOK_ENCRYPTION_KEY");
  return Buffer.from(key, "hex");
}

export function seal(value, id) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretKey(), nonce);
  cipher.setAAD(Buffer.from(String(id)));
  const data = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return ["v1", ...[nonce, data, cipher.getAuthTag()].map(b => b.toString("base64url"))].join(".");
}

export function unseal(value, id) {
  const [version, ...parts] = value.split(".");
  if (version !== "v1" || parts.length !== 3) throw new Error("Migrate webhook secrets");
  const [nonce, data, tag] = parts.map(part => Buffer.from(part, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", secretKey(), nonce, { authTagLength: 16 });
  decipher.setAAD(Buffer.from(String(id)));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
