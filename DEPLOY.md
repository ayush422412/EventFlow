# EventFlow deployment

The repository root contains a Render Blueprint for one free web service that runs Express and BullMQ together. Scheduled deliveries pause while the service sleeps. It uses the Dockerfile in Backend. Vercel serves the dashboard and proxies browser API requests.

## Render

1. Connect the GitHub repository to a new Blueprint using render.yaml from the repository root. Use the branch containing these changes.
2. Set MONGO_URI to a reachable MongoDB database including its database name. Allow connections from the Render service in the database network settings.
3. Set WEBHOOK_ENCRYPTION_KEY to the existing 64-character hex key if reusing endpoints. For a new database generate one locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep it stable and backed up. Changing it prevents recovery of stored signing secrets.
4. Set CLIENT_URL to the exact production dashboard origin without a trailing slash. Update it after Vercel assigns the final domain if needed.
5. Set REDIS_URL on the web service to the Upstash TLS connection string beginning with rediss://. Use a dedicated database with eviction disabled. The REST endpoint is incompatible with ioredis. Monitor command usage since BullMQ polls even when idle.
6. Confirm the API responds to GET /api/v1/health. This tests MongoDB connectivity only. Check the worker separately.

## Vercel

Import the same repository with root directory `frontend` and framework Vite. Leave `VITE_API_URL` unset so requests use `/api/v1` through the dashboard domain. The first rewrite in `frontend/vercel.json` forwards API requests to Render before the React Router fallback. Update its destination if the Render hostname changes. No `RENDER_API_ORIGIN` variable is needed. Keep secrets out of Vercel and the frontend bundle.

## Smoke test

Check /api/v1/health on the Vercel domain, log in, then reload a project URL. Use a test project and an HTTPS receiver you control. Subscribe to demo.created, submit one such event with a test API key and verify the receiver and Monitoring both show a successful delivery. A 201 response alone only confirms ingestion.

