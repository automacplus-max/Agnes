# Agnes Server

Private backend for the Agnes desktop application. The service is separate from the Tauri frontend so authentication, memory, model providers, and infrastructure can evolve independently.

## Included

- FastAPI API and PostgreSQL 17 in Docker Compose.
- Password hashing with Argon2 and signed bearer tokens.
- Registration protected by a setup key; login and current-user endpoint.
- User-scoped conversation and message retrieval.
- Chat endpoint backed by any OpenAI-compatible chat-completions provider.
- Alembic migration for the initial user/conversation/message schema.
- API bound to localhost by default.

## Configure and start

1. Copy `.env.example` to `.env`.
2. Replace `POSTGRES_PASSWORD`, `JWT_SECRET`, and `REGISTRATION_KEY` with three different long random alphanumeric values.
3. Configure `MODEL_BASE_URL` and `MODEL_NAME`. The URL is the provider's OpenAI-compatible base URL ending before `/chat/completions`. `MODEL_API_KEY` may be blank for local Ollama.
4. Run `docker compose up --build -d` from this directory.
5. Check `http://127.0.0.1:8000/health` and `http://127.0.0.1:8000/ready`.

For Ollama running on the same Windows host, use `http://host.docker.internal:11434/v1` as `MODEL_BASE_URL`, and set `MODEL_NAME` to the exact model tag installed in Ollama. Ensure Ollama is running and reachable from Docker.

## API

- `POST /auth/register`: requires setup key in both JSON body and `X-Agnes-Setup-Key` header.
- `POST /auth/login`: returns a bearer token.
- `GET /auth/me`: current account.
- `GET /conversations`: current user's conversations.
- `GET /conversations/{id}/messages`: messages for a conversation owned by the current user.
- `POST /chat`: sends a text message, persists user and assistant messages, and returns the reply. Pass `conversation_id` to continue a conversation.

Passwords must contain at least 12 characters. Access tokens expire after 14 days by default.

## Security and current limitations

Do not expose port 8000 publicly. This first API is intended for a private local test. Before public deployment, add HTTPS/reverse proxy, rate limiting, request-size limits, secret rotation, backup/restore, monitoring, and stronger account recovery controls. Registration currently remains available to anyone who knows the setup key. The desktop client stores its bearer token locally; use only on a trusted machine.

Image messages, streaming responses, tool execution, and semantic long-term memory retrieval are not implemented yet. Conversation history is persisted and supplied to the model as short-term chat context.

## Development

Install with `pip install -e ".[dev]"` from this directory. Run `pytest` after adding tests. Database migrations run automatically when the API container starts.
