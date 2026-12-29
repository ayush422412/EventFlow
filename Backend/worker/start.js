import "../src/config/environment.js";
import { checkEndpoints } from "../src/services/uptime.service.js";
import connectDatabase from "../src/config/database.config.js";
import mongoose from "mongoose";
import { setTimeout as sleep } from "node:timers/promises";
import Delivery from "../src/models/delivery.model.js";
import { secretKey } from "../src/utils/webhookSecret.util.js";
import { expandEvents } from "../src/services/eventOutbox.service.js";
import { createRedisConnections } from "./infra/redis/redis.connection.js";
import { createDeliveryQueue } from "./infra/bullmq/delivery.queue.js";
import { createDeliveryWorker } from "./infra/bullmq/delivery.worker.js";
import { enqueueDue } from "./infra/bullmq/delivery.scheduler.js";

const warn = () => console.error("Worker dependency unavailable. Check MongoDB and Redis.");
async function start() {
  secretKey();
  await connectDatabase();
  await Delivery.createIndexes();

  const { consumer, producer } = createRedisConnections(process.env.REDIS_URL);
  const queue = createDeliveryQueue(producer);
  const worker = createDeliveryWorker(consumer);
  for (const client of [consumer, producer, worker, queue]) client.on("error", warn);
  worker.on("failed", warn);
  let stopping = false;
  const stop = () => { stopping = true; };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  let nextCheck = 0;
  while (!stopping) {
    if (Date.now() >= nextCheck) {
      nextCheck = Date.now() + 30000;
      checkEndpoints().catch(warn);
    }
    await expandEvents().catch(warn);
    await enqueueDue(queue).catch(warn);
    await sleep(2000);
  }
  await worker.close();
  await queue.close();
  consumer.disconnect();
  producer.disconnect();
  await mongoose.disconnect();
}

start().catch(() => {
  console.error("Worker startup failed. Check encryption key, dependencies and connections.");
  process.exit(1);
});
