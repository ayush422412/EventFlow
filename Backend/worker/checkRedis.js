import "../src/config/environment.js";
import Redis from "ioredis";

const url = process.env.REDIS_URL;
if (!url || !/^rediss?:\/\//.test(url)) {
  console.error("Set REDIS_URL to a Redis connection string in Backend/.env.");
  process.exit(1);
}

const client = new Redis(url, {
  lazyConnect: true,
  connectTimeout: 5000,
  commandTimeout: 5000,
  retryStrategy: () => null,
});
let failure;
client.on("error", error => { failure = error; });
try {
  await client.connect();
  console.log("Redis:", await client.ping());
} catch (error) {
  const reason = failure ?? error;
  console.error("Redis check failed:", /WRONGPASS|NOAUTH/.test(reason.message)
    ? "Check Redis credentials" : reason.code ?? reason.name);
  process.exitCode = 1;
} finally {
  client.disconnect();
}
