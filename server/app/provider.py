import httpx
from fastapi import HTTPException

from .config import settings

SYSTEM_PROMPT = (
    "Eres AGNES, una inteligencia artificial personal. Responde en español claro, "
    "sin emojis ni símbolos decorativos. Sé honesta: no inventes hechos, no afirmes "
    "haber realizado acciones que no ejecutaste y pide aclaraciones cuando sean necesarias."
)


async def generate_reply(history: list[dict[str, str]]) -> str:
    if not settings.model_base_url or not settings.model_name:
        raise HTTPException(
            status_code=503,
            detail="El servidor todavía no tiene un modelo configurado. Configura MODEL_BASE_URL y MODEL_NAME.",
        )

    headers = {"Content-Type": "application/json"}
    if settings.model_api_key:
        headers["Authorization"] = f"Bearer {settings.model_api_key}"

    payload = {
        "model": settings.model_name,
        "messages": [{"role": "system", "content": SYSTEM_PROMPT}, *history],
        "stream": False,
    }
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(120.0, connect=10.0)) as client:
            response = await client.post(
                settings.model_base_url.rstrip("/") + "/chat/completions",
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
            content = data["choices"][0]["message"]["content"]
            if not isinstance(content, str) or not content.strip():
                raise ValueError("Empty model response")
            return content.strip()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=502, detail=f"El proveedor de IA respondió con error HTTP {exc.response.status_code}.")
    except (httpx.HTTPError, KeyError, IndexError, TypeError, ValueError):
        raise HTTPException(status_code=502, detail="No se pudo obtener una respuesta del proveedor de IA.")
