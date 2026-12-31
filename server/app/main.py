from fastapi import FastAPI
from sqlalchemy import text

from .db import engine

app = FastAPI(
    title="Agnes API",
    version="0.1.0",
    description="Private backend foundation for Agnes.",
)


@app.get("/health", tags=["system"])
def health() -> dict[str, str]:
    return {"status": "ok", "service": "agnes-api"}


@app.get("/ready", tags=["system"])
def ready() -> dict[str, str]:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ready", "database": "connected"}
