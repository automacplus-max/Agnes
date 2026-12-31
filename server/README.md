# Agnes Server

Backend foundation for the Agnes desktop application. The service is intentionally separate from the Tauri frontend so the model provider, memory system, and infrastructure can evolve without replacing the interface.

## Included in this first step

- FastAPI service with health and database-readiness endpoints.
- PostgreSQL 17 database in Docker Compose.
- Initial relational schema for users, conversations, and messages.
- User ownership on conversations, ready for authenticated multi-user access.
- API binds to localhost by default. No public access is enabled.

## Start locally

1. Copy `.env.example` to `.env`.
2. Set `POSTGRES_PASSWORD` to a long random alphanumeric password (letters and numbers only, to avoid URL-encoding issues).
3. Run `docker compose up --build -d` from this directory. The API container applies the versioned database migrations before starting.
4. Check `http://127.0.0.1:8000/health` and `http://127.0.0.1:8000/ready`.

## Important security boundary

This foundation does not expose chat, registration, login, or memory endpoints yet. Do not expose port 8000 to the internet. Before connecting the desktop app or deploying publicly, implement authentication, per-user authorization, HTTPS, secret management, migrations, rate limits, and automated tests.

## Planned layers

1. Authentication and user-scoped conversation persistence.
2. Model-provider interface (local or hosted) with streaming responses.
3. Long-term memory with explicit user controls and retrieval.
4. Tool execution with permission checks and audit logs.
5. Optional GPU workers for fine-tuning and model experiments.
