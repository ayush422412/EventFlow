# Event ingestion

Send POST /api/v1/events with Content-Type application/json and a project key
in the x-api-key header. Send only the following two fields.

```json
{ "type": "payment.completed", "payload": { "orderId": "123" } }
```

The type starts with a letter or digit and allows letters, digits, dots,
underscores, colons and hyphens up to 100 characters. The payload must be
a JSON object with at most 32 levels. Avoid secrets and sensitive data.
The app's default JSON body limit applies (100 KiB). A successful insert
returns 201 with data._id, data.type and data.createdAt. Each request creates
a new event. A retry may create a duplicate. New events are stored for asynchronous delivery. See DELIVERY.md.

Use the project owner's session or bearer token for both read routes.

- GET /api/v1/projects/:projectId/events?limit=20 returns data.items in descending
  ID order. Pass data.nextCursor as before to fetch the next page. Stop at null.
  The limit ranges from 1 to 100. Summaries omit payloads.
- GET /api/v1/projects/:projectId/events/:eventId includes the payload.

Invalid input returns 400, missing or invalid authentication returns 401,
inaccessible records return 404 and oversized requests return 413.

Run `node --test test/events.test.js` from Backend. The HTTP tests mock database
collections and require no running database.
