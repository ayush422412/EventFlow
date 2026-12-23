import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID, createHash } from "node:crypto";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import Event from "../src/models/event.model.js";
import User from "../src/models/user.model.js";
import Project from "../src/models/project.model.js";
import ApiKey from "../src/models/apiKey.model.js";

test("event ingestion and owner history over HTTP", async (t) => {
  const oid = () => new mongoose.Types.ObjectId();
  const owner = oid();
  const project = { _id: oid(), owner };
  const key = randomUUID();
  const hash = createHash("sha256").update(key).digest("hex");
  const keyId = oid();
  const rows = [];
  t.mock.method(ApiKey.collection, "findOne", async (filter) =>
    filter.keyHash === hash && filter.revokedAt === null
      ? { _id: keyId, owner, project: project._id } : null);
  t.mock.method(ApiKey.collection, "updateOne", async () => ({ matchedCount: 1 }));
  t.mock.method(Project.collection, "find", () => ({ toArray: async () => [project] }));
  t.mock.method(Project.collection, "findOne", async (filter) =>
    owner.equals(filter.owner) && project._id.equals(filter._id) ? project : null);
  t.mock.method(User.collection, "findOne", async ({ _id }) => ({ _id }));
  t.mock.method(Event.collection, "insertOne", async (doc) => {
    rows.unshift(doc);
    return { insertedId: doc._id };
  });
  t.mock.method(Event.collection, "find", (filter, options) => ({
    toArray: async () => rows.filter((row) => row.project.equals(filter.project) &&
      (!filter._id || String(row._id) < String(filter._id.$lt)))
      .slice(0, options.limit).map(({ _id, type, createdAt }) => ({ _id, type, createdAt })),
  }));
  t.mock.method(Event.collection, "findOne", async (filter) =>
    rows.find((row) => row._id.equals(filter._id) && row.project.equals(filter.project)) ?? null);

  const oldSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = randomUUID();
  const server = app.listen(0, "127.0.0.1");
  t.after(() => {
    server.close();
    if (oldSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = oldSecret;
  });
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port + "/api/v1";
  const history = base + "/projects/" + project._id + "/events";
  const get = (path, id = owner) => fetch(history + path, {
    headers: { Authorization: "Bearer " + jwt.sign({ id }, process.env.JWT_SECRET) },
  });
  const post = (body, value = key) => fetch(base + "/events", {
    method: "POST", headers: { "Content-Type": "application/json", "x-api-key": value },
    body: JSON.stringify(body),
  });
  const event = { type: "payment.completed", payload: { amount: 10, tags: [] } };
  assert.equal((await post(event, "invalid")).status, 401);
  for (const invalid of [{ ...event, project: oid() }, { ...event, type: " " },
    { ...event, payload: [] }, { ...event, payload: { nested: { $bad: true } } }]) {
    assert.equal((await post(invalid)).status, 400);
  }
  assert.equal(rows.length, 0);
  for (const payload of [{}, event.payload]) {
    const response = await post({ ...event, payload });
    assert.equal(response.status, 201);
    assert.deepEqual(Object.keys((await response.json()).data).sort(), ["_id", "createdAt", "type"]);
  }
  assert.ok(rows[0].apiKey.equals(keyId) && rows[0].project.equals(project._id));
  assert.equal((await fetch(history)).status, 401);
  assert.equal((await get("", oid())).status, 404);
  assert.equal((await get("?limit=101")).status, 400);
  assert.equal((await get("/" + oid())).status, 404);
  const first = (await (await get("?limit=1")).json()).data;
  assert.equal(first.nextCursor, String(rows[0]._id));
  const second = (await (await get("?before=" + first.nextCursor)).json()).data;
  assert.equal(second.items[0]._id, String(rows[1]._id));
  assert.equal(second.nextCursor, null);
  const detail = await get("/" + first.nextCursor);
  assert.equal(detail.headers.get("cache-control"), "no-store");
  assert.deepEqual((await detail.json()).data.payload, event.payload);
});
