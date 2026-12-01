"""Movies API - FastAPI, Pydantic, JWT y SQLAlchemy/SQLite."""
import os
import secrets
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Path, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path as FilePath
from fastapi.encoders import jsonable_encoder
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import InvalidTokenError
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from bd.database import Base, engine, get_db
from models.movie import MovieDB
from user_jwt import createToken, validateToken

app = FastAPI(
    title="Aprendiendo FastAPI - Movies",
    description="Práctica de películas, Pydantic, JWT y persistencia SQLite con SQLAlchemy",
    version="0.0.2",
)
# Frontend servido desde el mismo origen de la API.
FRONTEND_DIR = FilePath(__file__).resolve().parent / "frontend"
# Permitir otros orígenes únicamente si se configuran expresamente.
allowed_origins = [item.strip() for item in os.getenv("CORS_ORIGINS", "http://127.0.0.1:5500,http://localhost:5500").split(",") if item.strip()]
app.add_middleware(CORSMiddleware, allow_origins=allowed_origins, allow_credentials=False,
                   allow_methods=["GET", "POST", "PUT", "DELETE"],
                   allow_headers=["Authorization", "Content-Type"])
app.mount("/app/assets", StaticFiles(directory=str(FRONTEND_DIR)), name="frontend_assets")
Base.metadata.create_all(bind=engine)
security = HTTPBearer(auto_error=False)


class User(BaseModel):
    email: str
    password: str


class Movie(BaseModel):
    id: int = Field(ge=1, le=100)
    title: str = Field(min_length=3, max_length=60)
    overview: str = Field(min_length=3, max_length=500)
    year: int = Field(ge=1888, le=2100)
    rating: float = Field(ge=0, le=10)
    category: str = Field(min_length=3, max_length=15)


def require_token(credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)]):
    if credentials is None:
        raise HTTPException(status_code=401, detail="Se requiere autenticación JWT", headers={"WWW-Authenticate": "Bearer"})
    try:
        payload = validateToken(credentials.credentials)
        if not payload.get("sub"):
            raise ValueError("Token sin usuario")
    except (InvalidTokenError, ValueError):
        raise HTTPException(status_code=401, detail="Token inválido o vencido", headers={"WWW-Authenticate": "Bearer"})
    return payload


@app.post("/login", tags=["authentication"])
def login(user: User):
    # Credenciales didácticas: NO son un sistema de usuarios para producción.
    # En la nube es obligatorio definir las credenciales en Variables.
    local = os.getenv("APP_ENV", "development").lower() != "production"
    email = os.getenv("DEMO_EMAIL", "alumno@ejemplo.com" if local else "")
    password = os.getenv("DEMO_PASSWORD", "1234" if local else "")
    if not email or not password:
        raise HTTPException(status_code=503, detail="Configure DEMO_EMAIL y DEMO_PASSWORD en el servidor")
    if not (secrets.compare_digest(user.email, email) and secrets.compare_digest(user.password, password)):
        raise HTTPException(status_code=401, detail="Credenciales incorrectas")
    return {"access_token": createToken({"sub": user.email}), "token_type": "bearer"}


@app.get("/", tags=["inicio"], response_class=HTMLResponse)
def read_root():
    return "<h2>Movies API</h2><p><a href='/app'>Abrir catálogo</a> | <a href='/docs'>Swagger UI</a></p>"


@app.get("/movies", tags=["Movies"], dependencies=[Depends(require_token)])
def get_movies(db: Session = Depends(get_db)):
    data = db.query(MovieDB).order_by(MovieDB.id).all()
    return JSONResponse(content=jsonable_encoder(data))


@app.get("/movies/", tags=["Movies"])
def get_movies_by_category(
    category: str = Query(min_length=3, max_length=15),
    db: Session = Depends(get_db),
):
    data = db.query(MovieDB).filter(MovieDB.category.ilike(category)).order_by(MovieDB.id).all()
    return jsonable_encoder(data)


@app.get("/movies/{id}", tags=["Movies"])
def get_movie(id: int = Path(ge=1, le=100), db: Session = Depends(get_db)):
    movie = db.get(MovieDB, id)
    if movie is None:
        raise HTTPException(status_code=404, detail="Recurso no encontrado")
    return jsonable_encoder(movie)


@app.post("/movies", tags=["Movies"], status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_token)])
def create_movie(movie: Movie, db: Session = Depends(get_db)):
    if db.get(MovieDB, movie.id) is not None:
        raise HTTPException(status_code=409, detail="Ya existe una película con ese ID")
    record = MovieDB(**movie.model_dump())
    db.add(record)
    try:
        db.commit()
        db.refresh(record)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Ya existe una película con ese ID")
    return JSONResponse(status_code=201, content={"message": "Se ha cargado una nueva película", "movie": jsonable_encoder(record)})


@app.put("/movies/{id}", tags=["Movies"], dependencies=[Depends(require_token)])
def update_movie(movie: Movie, id: int = Path(ge=1, le=100), db: Session = Depends(get_db)):
    record = db.get(MovieDB, id)
    if record is None:
        raise HTTPException(status_code=404, detail="Recurso no encontrado")
    if movie.id != id:
        raise HTTPException(status_code=400, detail="El ID del JSON debe coincidir con el ID de la ruta")
    for key, value in movie.model_dump(exclude={"id"}).items():
        setattr(record, key, value)
    db.commit()
    db.refresh(record)
    return {"message": "Se ha modificado la película", "movie": jsonable_encoder(record)}


@app.delete("/movies/{id}", tags=["Movies"], dependencies=[Depends(require_token)])
def delete_movie(id: int = Path(ge=1, le=100), db: Session = Depends(get_db)):
    record = db.get(MovieDB, id)
    if record is None:
        raise HTTPException(status_code=404, detail="Recurso no encontrado")
    db.delete(record)
    db.commit()
    return {"message": "Se ha eliminado una película"}


@app.get("/health", tags=["inicio"])
def health():
    return {"status": "ok"}


@app.get("/app", tags=["inicio"], include_in_schema=False)
@app.get("/app/", tags=["inicio"], include_in_schema=False)
def frontend():
    return FileResponse(str(FRONTEND_DIR / "index.html"))
