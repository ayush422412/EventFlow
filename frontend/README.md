# EventFlow dashboard

The React dashboard provides account access, project management, API key controls, webhook configuration, delivery monitoring, and project analytics.

## Development

From this directory, install dependencies and start Vite:

```sh
npm install
npm run dev
```

Create `.env.local` with `VITE_API_URL=http://localhost:5000/api/v1` for local development. Set the backend `CLIENT_URL` to the Vite origin, usually `http://localhost:5173`. See the repository [README](../README.md) and [deployment guide](../DEPLOY.md) for setup details.

## Production build

```sh
npm run build
npm run preview
```
