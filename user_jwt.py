"""JWT para el ejercicio educativo. No utilizar las credenciales demo en producción."""
import os
from datetime import datetime, timedelta, timezone
import jwt
from jwt import InvalidTokenError

SECRET_KEY = os.getenv("SECRET_KEY", "solo-desarrollo-cambiar-esta-clave-secreta")
if os.getenv("APP_ENV", "development").lower() == "production" and (not os.getenv("SECRET_KEY") or len(SECRET_KEY) < 32):
    raise RuntimeError("Para desplegar, configure SECRET_KEY con al menos 32 caracteres aleatorios")
ALGORITHM = "HS256"


def createToken(data: dict) -> str:
    payload = data.copy()
    payload["exp"] = datetime.now(timezone.utc) + timedelta(minutes=30)
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def validateToken(token: str) -> dict:
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
