import { Worker } from "bullmq";
import { processDelivery } from "../../../src/services/deliveryProcessing.service.js";
import { deliveryQueueName } from "./delivery.queue.js";

export function createDeliveryWorker(connection) {
  return new Worker(deliveryQueueName, job => processDelivery(job.data), {
    connection,
    concurrency: 5,
    limiter: { max: 50, duration: 1000 },
  });
}
