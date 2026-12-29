import "./config/environment.js";
import { fork } from "node:child_process";

import app from "./app.js";
import connectDatabase from "./config/database.config.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDatabase();

    const server = app.listen(PORT, () => {
        console.log(`EventFlow server running on port ${PORT}`);
    });

    // Free Render demo shares a container. Local standalone workers still work.
    if (process.env.RUN_WORKER === "true") {
        const worker = fork(new URL("../worker/start.js", import.meta.url));
        let stopping = false;
        const stop = () => {
            if (stopping) return;
            stopping = true;
            server.close();
            worker.kill("SIGTERM");
            setTimeout(() => process.exit(1), 25000).unref();
        };
        process.once("SIGINT", stop);
        process.once("SIGTERM", stop);
        worker.once("exit", code => {
            if (!stopping) console.error("Delivery worker stopped unexpectedly");
            process.exit(stopping && code === 0 ? 0 : 1);
        });
    }
};

startServer();
