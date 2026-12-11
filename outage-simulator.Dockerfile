# syntax=docker/dockerfile:1

# ---------- Build stage: compile the client and the server-actions server ----------
FROM node:22-slim AS build

WORKDIR /opt/app-root

# Install dependencies first so this layer is cached between source changes.
# Install inside the image (never copy the host's node_modules) so the
# platform-specific binaries (esbuild, rollup, tailwind oxide) match Linux.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Type-checks, then builds:
#   dist/index.html + dist/assets  - the React client
#   dist/actions.js                - the bundled *.server.ts functions
#   dist/server.js                 - an Express server that serves both
RUN npm run build

# The generated server has no SPA fallback, so reloading a client route such as
# /app or /tutorial would return "Cannot GET". Send other GET requests for
# extension-less paths to index.html so React Router can handle them; missing
# files (e.g. /assets/x.js) still 404. The server actions are POSTs under /api
# and are unaffected. Also exit cleanly on SIGTERM so `docker stop` doesn't
# have to wait for the kill timeout.
RUN cat >> dist/server.js <<'EOF'

app.get(/^[^.]*$/, (req, res) => {
    res.sendFile('index.html', { root: 'dist' });
});

for (const signal of ['SIGTERM', 'SIGINT']) {
    process.on(signal, () => process.exit(0));
}
EOF

# ---------- Dependencies stage: production packages only ----------
FROM node:22-slim AS deps

WORKDIR /opt/app-root

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ---------- Runtime stage ----------
FROM node:22-slim

ENV NODE_ENV=production \
    PORT=5173

WORKDIR /opt/app-root

COPY --from=deps /opt/app-root/node_modules ./node_modules
COPY --from=build /opt/app-root/dist ./dist
COPY package.json ./

# Run as the unprivileged user that ships with the Node image.
USER node

# DB_HOST / DB_USER / DB_PASSWORD / DB_NAME / OSRM_URL / SCENARIO_NAME come from
# the environment at runtime (e.g. env_file: .env in docker-compose).
EXPOSE 5173

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"

# server.js serves static files from the relative path 'dist', so it must run
# from /opt/app-root.
CMD ["node", "dist/server.js"]
