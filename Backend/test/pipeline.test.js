import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import Project from "../src/models/project.model.js";
import Delivery from "../src/models/delivery.model.js";
import Endpoint from "../src/models/webhookEndpoint.model.js";
import { createWebhookEndpoint } from "../src/services/webhookEndpoint.service.js";
import { ingestEvent } from "../src/services/event.service.js";
import { expandEvents } from "../src/services/eventOutbox.service.js";
import { enqueueDue } from "../worker/infra/bullmq/delivery.scheduler.js";
import { processDelivery } from "../src/services/deliveryProcessing.service.js";
import { dispatch } from "../src/services/deliveryDispatch.service.js";
import { analytics } from "../src/services/deliveryAnalytics.service.js";
import { replay } from "../src/services/deliveryReplay.service.js";

test("ingestion through reporting with isolated local MongoDB", {
  skip: process.env.TEST_LOCAL_MONGO !== "1",
}, async t => {
  const database = "eventflow_test_" + crypto.randomUUID().replaceAll("-", "");
  await mongoose.connect("mongodb://127.0.0.1:27017/" + database, { serverSelectionTimeoutMS: 4000 });
  t.after(async () => {
    if (mongoose.connection.name === database) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  process.env.WEBHOOK_ENCRYPTION_KEY = crypto.randomBytes(32).toString("hex");
  const owner = new mongoose.Types.ObjectId();
  const project = await Project.create({ owner, name: "Test" });
  const { endpoint, signingSecret } = await createWebhookEndpoint({
    userId: owner, projectId: project._id, name: "Receiver", url: "https://example.org/hook",
  });
  assert.ok(!endpoint.signingSecret);
  assert.ok((await Endpoint.collection.findOne({ _id: endpoint._id })).signingSecret.startsWith("v1."));
  const apiKey = { _id: new mongoose.Types.ObjectId(), project, owner };
  await ingestEvent({ apiKey, project, type: "order.created", payload: { amount: 12 } });
  await Delivery.init();
  await expandEvents();
  await expandEvents();
  const jobs = [];
  const queue = { addBulk: batch => jobs.push(...batch) };
  await enqueueDue(queue);
  assert.equal(jobs.length, 1);
  const id = jobs[0].data.id;
  const receiver = status => job => dispatch(job, async (url, { body, headers }) => {
    assert.equal(url, endpoint.url);
    const signed = headers["x-eventflow-timestamp"] + "." + id + "." + body;
    const expected = crypto.createHmac("sha256", signingSecret).update(signed).digest("hex");
    assert.equal(headers["x-eventflow-signature"], "v1=" + expected);
    return status;
  });
  await processDelivery(jobs[0].data, receiver(400));
  assert.equal((await analytics(project._id, 7)).counts.dead, 1);
  await replay(project._id, id);
  await enqueueDue(queue);
  assert.equal(jobs.length, 2);
  await processDelivery(jobs[1].data, receiver(204));
  const report = await analytics(project._id, 7);
  assert.equal(report.successRate, 100);
  assert.equal(report.events, 1);
  assert.equal(report.backlog, 0);
  assert.equal((await Delivery.findById(id)).history.length, 2);
});
