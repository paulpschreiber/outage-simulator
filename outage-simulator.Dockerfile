FROM node:22-slim

WORKDIR /opt/app-root

# Install dependencies first so this layer is cached between source changes.
# Install inside the image (never copy the host's node_modules) so the
# platform-specific binaries (esbuild, rollup, tailwind oxide) match Linux.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# The server actions (*.server.ts) run inside the Vite server, which also
# serves the React client.
# DB_HOST / DB_USER / DB_PASSWORD / DB_NAME / VITE_OSRM_URL come from the
# environment at runtime (e.g. env_file: .env in docker-compose).
EXPOSE 5173

# --host 0.0.0.0 makes the server reachable from outside the container.
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]
