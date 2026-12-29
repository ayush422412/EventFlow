import "../src/config/environment.js";
import mongoose from "mongoose";
import connectDatabase from "../src/config/database.config.js";

// Check Atlas independently of Express, Redis and the frontend.
await connectDatabase();
try {
    await mongoose.connection.db.admin().ping();
    console.log("MongoDB ping succeeded.");
    if (mongoose.connection.name === "test") {
        console.log("Using the test database. Check the URI database name if data is missing.");
    }
} catch (error) {
    console.error("MongoDB ping failed:", error.name, error.code);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
