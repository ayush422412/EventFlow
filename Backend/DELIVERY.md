# Operating EventFlow delivery

Run these commands from Backend using Node 24. The API and worker are separate
processes. Do not start the worker against real data until destinations and
outbound network controls have been reviewed.

## First setup

1. Run npm ci for the existing backend and npm install --prefix worker for the
   new BullMQ and ioredis dependencies. Review and retain the generated worker
   lockfile before deployment.
2. Add WEBHOOK_ENCRYPTION_KEY to the API and worker environments. Use the same
   32 random bytes encoded as 64 hexadecimal characters. Keep it in a secrets
   manager and back it up. For local PowerShell, with no existing key, generate
   directly into the ignored Backend/.env file once:

   ~~~powershell
   node -e "const fs=require('node:fs');require('dotenv/config');if(process.env.WEBHOOK_ENCRYPTION_KEY!==undefined)throw Error('Key already configured');fs.appendFileSync('.env','\nWEBHOOK_ENCRYPTION_KEY='+require('node:crypto').randomBytes(32).toString('hex')+'\n')"
   ~~~

3. Back up MongoDB. Stop writers and run node scripts/migrateSecrets.js with
   MONGO_URI set. The migration verifies already sealed values and converts
   existing plaintext endpoint secrets in place. A partial run can be resumed
   with the same key. Never regenerate the key over existing encrypted data.
4. For development, run `npm --prefix worker run redis:up` and set
   REDIS_URL=redis://127.0.0.1:6379 in Backend/.env. Use authenticated, private
   Redis with TLS, persistence and no eviction in production.
5. Start the API with npm start and run node worker/start.js separately.
   Use the existing frontend npm run dev command and open a project's Monitoring page.

## Where to make changes

- `src/services/` contains delivery processing, dispatch, transport, replay, analytics and the event outbox.
- `src/utils/` contains signing, encryption and retry policy helpers.
- `worker/infra/redis/` contains the Redis connection factory and local Compose configuration.
- `worker/infra/bullmq/` contains the delivery queue, scheduler and consumer.
- `worker/start.js` manages startup, polling and shutdown. Run `npm --prefix worker start` from Backend.

Stop local Redis with `npm --prefix worker run redis:down`. The named volume is preserved.

## Delivery contract

Only newly ingested events enter the MongoDB outbox. Starting the worker can
release accumulated work. It matches active endpoints created by ingestion time.
Editing an endpoint after ingestion invalidates earlier pending deliveries.
A skipped delivery requires a new event. Requests require public IPv4 HTTPS
on port 443. Redirects are never followed. Allow only intended destinations
through an independent egress firewall. Keep private routes, metadata services
and organization-internal public IP ranges inaccessible.

Consume the raw JSON bytes. Recompute HMAC-SHA256 with the original whsec_ string
as UTF-8 key over timestamp + "." + deliveryId + "." + rawBody. Compare the
hex digest prefixed with v1= to X-EventFlow-Signature in constant time.
Use X-EventFlow-Timestamp (Unix seconds) and X-EventFlow-Id. Reject stale
timestamps and deduplicate delivery IDs, including manual replays. A crash
after the receiver accepts a POST can cause a duplicate.

HTTP 2xx completes a delivery. Network errors, timeouts, HTTP 408, 425, 429 and
5xx get up to five total attempts with minimum delays of 5, 10, 20 and 40
seconds. The scheduler polls every two seconds. The request deadline is ten
seconds and expired claims are reclaimed after one minute. MongoDB holds dead
letters and the last 25 attempts. Redis jobs contain identifiers and counters.
Do not log payloads, secret values or Redis URLs.

## Project monitoring

With the owner's authenticated session, under /api/v1/projects/:projectId/deliveries:

- GET / accepts state, event and before filters. Use nextCursor for 25-row pages.
- GET /analytics?days=7 accepts 1, 7 or 30 UTC calendar days including today.
  Delivery status counts are by creation date, not attempt date. Success rate
  excludes skipped and unfinished deliveries. Backlog counts unmatched events
  across all dates. A growing backlog or aging pending records warrants a check
  of worker logs and Redis connectivity.
- POST /:deliveryId/retry requeues a dead record and resets its attempt budget.
  Confirm downstream deduplication before replay.

## Verification

Run node --test test/*.test.js. Set TEST_LOCAL_MONGO=1 for the pipeline test.
It creates and removes an isolated database on localhost:27017 with simulated
queue and receiver. For a live staging check use a dedicated project and a
controlled public HTTPS receiver, submit a sample from EVENTS.md, return 503
then 204 and verify both attempts under Monitoring. Check that a 400 response
appears as failed and a manual retry returns 202. Never use production payloads
for this check.
