import Redis from "ioredis";

export function createRedisConnections(url) {
  if (!url) throw new Error("Configure REDIS_URL");

  // A consumer waits for Redis recovery. The scheduler can retry on its next poll.
  return {
    consumer: new Redis(url, { maxRetriesPerRequest: null }),
    producer: new Redis(url, { maxRetriesPerRequest: 1 }),
  };
}
