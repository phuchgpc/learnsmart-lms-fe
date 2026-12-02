# Keep NODE_VERSION in sync with .nvmrc and the Node version of .github/workflows/ci.yml.
ARG NODE_VERSION=22

# ---- build: compile the SPA ----
FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# The image is environment-neutral: the real values arrive at start-up through
# /env-config.js (docker/40-env-config.sh), which wins over these build-time ones.
ENV VITE_API_URL=http://localhost:8000 \
    VITE_API_MOCK=false
RUN npm run build

# ---- runtime: nginx, non-root, port 8080 ----
FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY docker/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --chmod=755 docker/40-env-config.sh /docker-entrypoint.d/40-env-config.sh
COPY --from=build /app/dist /usr/share/nginx/html
# The entrypoint (non-root) writes env-config.js into the web root.
USER root
RUN chown -R nginx:nginx /usr/share/nginx/html
USER nginx

# Runtime configuration (see README): written to /env-config.js when the container starts.
ENV LMS_API_URL=http://localhost:8000 \
    LMS_OAUTH_CLIENT_ID=lms-default-client \
    LMS_TURNSTILE_SITE_KEY="" \
    LMS_BACKEND_UPSTREAM=http://host.docker.internal:8000

EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --retries=5 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/health || exit 1
