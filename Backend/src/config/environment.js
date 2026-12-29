import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

// Resolve from the backend directory even when launched from the repo root.
dotenv.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)), quiet: true });
