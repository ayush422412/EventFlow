
import express from "express";

import errorMiddleware from "./middlewares/errorMiddleware.js";

const app = express();

app.use(express.json());

// Health check
app.get("/api/v1/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "EventFlow API is running"
    });
});

// Centralized error middleware
app.use(errorMiddleware);

export default app;
