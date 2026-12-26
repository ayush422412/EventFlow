import "dotenv/config";
import mongoose from "mongoose";
import { Queue, Worker } from "bullmq";
import Redis from "ioredis";
import { setTimeout as sleep } from "node:timers/promises";
import Delivery from "../src/models/delivery.model.js";
import { secretKey } from "../src/utils/webhookSecret.js";
import { processDelivery } from "../src/services/processDelivery.js";
import { expandEvents } from "../src/services/outbox.js";
import { enqueueDue } from "./schedule.js";

const warn = () => console.error("Worker dependency unavailable. Check MongoDB and Redis.");
async function start() {
  secretKey();
  if (!process.env.REDIS_URL) throw new Error();
  await mongoose.connect(process.env.MONGO_URI);
  await Delivery.createIndexes();

  const connection = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: null });
  const producer = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 1 });
  const name = "eventflow-deliveries";
  const queue = new Queue(name, { connection: producer });
  const worker = new Worker(name, job => processDelivery(job.data), {
    connection, concurrency: 5, limiter: { max: 50, duration: 1000 },
  });
  for (const client of [connection, producer, worker, queue]) client.on("error", warn);
  worker.on("failed", warn);
  let stopping = false;
  const stop = () => { stopping = true; };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  while (!stopping) {
    await expandEvents().catch(warn);
    await enqueueDue(queue).catch(warn);
    await sleep(2000);
  }
  await worker.close();
  await queue.close();
  connection.disconnect();
  producer.disconnect();
  await mongoose.disconnect();
}

start().catch(() => {
  console.error("Worker startup failed. Check encryption key, dependencies and connections.");
  process.exit(1);
});
