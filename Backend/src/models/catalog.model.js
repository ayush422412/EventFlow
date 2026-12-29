import mongoose from "mongoose";
import { z } from "zod";

const label = z.string().trim().min(1).max(100);
const template = z.string().max(4096).refine(value =>
  !Array.from(new URLSearchParams(value).keys()).some(key =>
    /authorization|cookie|api[-_]?key|token|password|secret|signature/i.test(key)),
  "Enter credentials only in the tester, outside saved templates"
);
export const endpointInput = z.strictObject({
  name: label, folder: label, method: z.enum(["GET","POST","PUT","PATCH","DELETE"]),
  path: z.string().trim().max(1024).regex(/^\/(?!\/)[^\\?#\s]*$/, "Use a path starting with /"),
  description: z.string().max(500), active: z.boolean(),
  auth: z.enum(["None","Bearer","API key"]),
  headers: template, query: template,
  body: z.string().max(12000), response: z.string().max(12000),
  expected: z.number().int().min(100).max(599),
  monitor: z.boolean().default(false)
}).refine(e => !e.monitor || (e.method === "GET" && e.auth === "None" && !e.query && !e.headers),
  "Monitoring requires a public GET endpoint without headers or query parameters");
export const apiInput = z.strictObject({
  name: label, version: label, description: z.string().max(500),
  baseUrl: z.string().url().max(500).refine(value => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash;
  }, "Enter an HTTPS base URL without credentials, query or fragment")
});
const ref = mongoose.Schema.Types.ObjectId;
const catalog = new mongoose.Schema({
  project: { type: ref, index: true }, name: String, version: String, baseUrl: String, description: String,
  endpoints: [{ name: String, folder: String, method: String, path: String, description: String,
    active: Boolean, auth: String, headers: String, query: String, body: String, response: String,
    expected: Number, monitor: Boolean, nextCheck: Date }]
}, { timestamps: true });
catalog.index({project:1, name:1, version:1}, {unique:true});
export const Catalog = mongoose.model("Catalog", catalog);

const sample = new mongoose.Schema({
  project: ref, endpoint: ref, name: String, url: String, method: String,
  source: String, status: Number, durationMs: Number, outcome: String,
  at: {type: Date, default: Date.now, expires: "90d"}
});
sample.index({project:1, at:-1});
export const Sample = mongoose.model("Sample", sample);
