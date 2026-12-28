import "dotenv/config";
import mongoose from "mongoose";
import Endpoint from "../src/models/webhookEndpoint.model.js";
import { seal, unseal, secretKey } from "../src/utils/webhookSecret.util.js";

try {
  secretKey();
  await mongoose.connect(process.env.MONGO_URI);
  let migrated = 0;
  for await (const doc of Endpoint.find().select("+signingSecret").lean().cursor()) {
    const { _id, signingSecret } = doc;
    if (signingSecret.startsWith("v1.")) {
      unseal(signingSecret, _id);
      continue;
    }
    if (!/^whsec_[a-f0-9]{64}$/.test(signingSecret)) throw new Error();
    const result = await Endpoint.collection.updateOne(
      { _id, signingSecret }, { $set: { signingSecret: seal(signingSecret, _id) } }
    );
    migrated += result.modifiedCount;
  }
  console.log("Migrated endpoints:", migrated);
} catch {
  console.error("Migration stopped. Check database, encryption key and existing secret format.");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
