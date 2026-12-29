FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY worker/package.json ./worker/
RUN npm --prefix worker install --omit=dev --no-audit --no-fund
COPY src ./src
COPY worker/infra ./worker/infra
COPY worker/start.js ./worker/
USER node
EXPOSE 10000
ENV PORT=10000
CMD ["node", "src/server.js"]
