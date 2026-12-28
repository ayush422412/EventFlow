import { Queue } from "bullmq";

export const deliveryQueueName = "eventflow-deliveries";

export function createDeliveryQueue(connection) {
  return new Queue(deliveryQueueName, { connection });
}
