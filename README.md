# EventFlow

![EventFlow](frontend/public/eventflow.svg)

EventFlow helps teams send application events to webhook destinations and monitor each delivery from one dashboard. It provides project scoped credentials, signed webhook requests, retry scheduling, delivery history, and operational analytics.

## Features

- Create projects and manage project API keys.
- Ingest typed events with nested JSON payloads.
- Configure webhook destinations with encrypted signing secrets.
- Sign timestamped delivery envelopes with HMAC-SHA256.
- Queue deliveries with BullMQ and Redis, including bounded retries and dead letter replay.
- Inspect delivery attempts, event volume, and delivery outcomes in the dashboard.
- Restrict outbound webhook requests to public IPv4 destinations and HTTPS.

## Screenshots

Dashboard screenshots are not included yet. The dashboard requires an authenticated account and a working backend connection; the local database hostname could not resolve in the environment used to prepare this README. Add genuine app screenshots to `docs/screenshots/` and link them here when available.

## Technology

| Area | Tools |
| --- | --- |
| Frontend | React, Vite, React Router, Redux Toolkit Query, Tailwind CSS |
| API | Node.js, Express, MongoDB, Mongoose, Zod |
| Delivery | Redis, BullMQ, HMAC-SHA256, AES-GCM |

## Run locally

Requirements: Node.js, MongoDB, and Redis.

1. Create `Backend/.env` with your local configuration. Do not commit this file.

   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/eventflow
   JWT_SECRET=replace-with-a-long-random-secret
   JWT_EXPIRES_IN=1d
   CLIENT_URL=http://localhost:5173
   NODE_ENV=development
   REDIS_URL=redis://127.0.0.1:6379
   RUN_WORKER=true
   WEBHOOK_ENCRYPTION_KEY=replace-with-64-hex-characters
   ```

   `WEBHOOK_ENCRYPTION_KEY` must be a stable 32-byte key encoded as 64 hexadecimal characters. Keep it private and backed up; changing it makes existing encrypted endpoint secrets unreadable.

2. Install and start the backend:

   ```sh
   cd Backend
   npm install
   npm run dev
   ```

3. In the `frontend` directory, create `.env.local` with the backend API URL:

   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```

4. In a separate terminal, start the frontend:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

   Open the local URL printed by Vite. With `RUN_WORKER=true`, the backend starts the delivery worker alongside the API.

## Deployment

See [DEPLOY.md](DEPLOY.md) for the Render API/worker and Vercel dashboard setup.

## API health check

After the backend starts, check `GET /api/v1/health` on the backend origin. This endpoint reports API and database health.
