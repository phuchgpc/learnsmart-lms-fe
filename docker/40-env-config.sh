#!/bin/sh
# Writes /env-config.js from the container environment, so one image serves every environment.
# Values are JSON-escaped; the mock backend is never enabled in the image.
set -eu

target=/usr/share/nginx/html/env-config.js

json_escape() {
  printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' | tr -d '\n\r'
}

cat > "$target" <<JS
window.__LMS_ENV__ = {
  VITE_API_URL: "$(json_escape "${LMS_API_URL:-}")",
  VITE_OAUTH_CLIENT_ID: "$(json_escape "${LMS_OAUTH_CLIENT_ID:-}")",
  VITE_TURNSTILE_SITE_KEY: "$(json_escape "${LMS_TURNSTILE_SITE_KEY:-}")",
  VITE_API_MOCK: "false"
};
JS
echo "40-env-config: wrote $target (API ${LMS_API_URL:-unset})"
