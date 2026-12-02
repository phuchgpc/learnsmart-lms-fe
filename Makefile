.DEFAULT_GOAL := help

# Match the host user (bind mount) and allow another port: make up WEB_PORT=5174
export LMS_UID ?= $(shell id -u)
export LMS_GID ?= $(shell id -g)
export WEB_PORT ?= 5173

help: ## List targets
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN{FS=":.*?## "}{printf "  %-14s %s\n",$$1,$$2}'

hooks: ## Enable the commit-msg hook (Conventional Commits)
	git config core.hooksPath .githooks

init: ## Copy .env.local, then start the dev server
	@test -f .env.local || cp .env.example .env.local
	docker compose up -d
up: ## Start the dev server (http://localhost:5173)
	docker compose up -d
down: ## Stop everything
	docker compose --profile prod down
restart: ## Restart the dev server
	docker compose restart web
logs: ## Tail logs
	docker compose logs -f --tail=100
sh: ## Shell in the web container
	docker compose exec web sh

lint: ## ESLint
	docker compose exec web npm run lint
format: ## Prettier (write)
	docker compose exec web npm run format
typecheck: ## tsc -b
	docker compose exec web npm run typecheck
test: ## Vitest
	docker compose exec web npm test
build: ## Production build into dist/
	docker compose exec web npm run build
check: ## typecheck + lint + prettier + test + build (what CI runs)
	docker compose exec web sh -c "npm run typecheck && npm run lint && npx prettier --check . && npm test && npm run build"

image: ## Build the production image (lms-web:local)
	docker build -t lms-web:local .
image-run: image ## Run the production image on http://localhost:8080
	docker run --rm -p 8080:8080 --add-host host.docker.internal:host-gateway \
		-e LMS_API_URL=$${LMS_API_URL:-http://localhost:8000} lms-web:local

gen-api: ## Generate src/lib/api/schema.d.ts: make gen-api SCHEMA=../learnsmart-lms-be/app/schema.yml
	docker compose exec -e OPENAPI_SCHEMA=$(SCHEMA) web npm run gen:api
