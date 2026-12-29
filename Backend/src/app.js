import deliveryRoutes from "./routes/delivery.routes.js";

import workspace from "./routes/workspace.routes.js";
import express from "express";
import mongoose from "mongoose";

import authRoutes from "./routes/auth.routes.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import projectRoutes from "./routes/project.routes.js";
import apiKeyRoutes from "./routes/apikey.routes.js";
import eventRoutes from "./routes/event.routes.js";
import webhookEndpointRoutes from "./routes/webhookEndpoint.routes.js";


const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));


// Health check
app.get("/api/v1/health", (req, res) => {
    const databaseStatus =
        mongoose.connection.readyState === 1
            ? "connected"
            : "disconnected";

    const isHealthy = databaseStatus === "connected";

    res.status(isHealthy ? 200 : 503).json({
        success: isHealthy,
        application: "EventFlow",
        status: isHealthy ? "healthy" : "unhealthy",
        services: {
            database: databaseStatus
        }
    });
});

app.use("/api/v1/workspace", workspace);
// Authentication routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/projects", projectRoutes);
app.use("/api/v1/projects/:projectId/webhook-endpoints", webhookEndpointRoutes);
app.use("/api/v1/projects/:projectId/deliveries", deliveryRoutes);
app.use("/api/v1", apiKeyRoutes);

// Error handling
app.use(errorMiddleware);

export default app;
