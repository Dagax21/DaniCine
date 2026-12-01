# Movies API — FastAPI + Pydantic + JWT + SQLite + Frontend

Proyecto académico: CRUD de películas, autenticación JWT, persistencia con SQLAlchemy y una interfaz HTML/CSS/JavaScript.

## Ejecutar localmente

En Windows (CMD), desde la carpeta principal:

```cmd
py -m venv venv
venv\Scripts\activate.bat
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --port 4000
```

- **Frontend:** http://127.0.0.1:4000/app
- **Swagger:** http://127.0.0.1:4000/docs
- **Salud:** http://127.0.0.1:4000/health

En local se conservan las credenciales didácticas `alumno@ejemplo.com` y `1234` del ejercicio anterior. **Nunca las utilices en un despliegue público.**

## Subir a GitHub

1. Crea un repositorio vacío en GitHub (sin README inicial).
2. Abre la carpeta del proyecto con VS Code → Terminal CMD y ejecuta:

```cmd
git init
git add .
git commit -m "Proyecto FastAPI CRUD JWT SQLite y frontend"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
git push -u origin main
```

No subas `venv/`, `.env` ni `movies.sqlite` (ya se excluyen mediante `.gitignore`). Si Git solicita identidad configura `git config --global user.name "Tu nombre"` y `git config --global user.email "tu-correo@example.com"`.

## Desplegar en Railway con SQLite persistente

1. En Railway crea **New Project → Deploy from GitHub Repo** y selecciona el repositorio.
2. El proyecto contiene `Dockerfile`: Railway puede construir la imagen Docker automáticamente.
3. Dentro del servicio agrega **Volume** y configúralo con la ruta de montaje **`/data`**.
4. En **Variables**, configura:
   - `APP_ENV=production`
   - `SECRET_KEY=` una cadena aleatoria de **al menos 32 caracteres** (por ejemplo, genera una con `python -c "import secrets; print(secrets.token_urlsafe(48))"`). **No publiques la clave**.
   - `DEMO_EMAIL=` correo de demostración propio
   - `DEMO_PASSWORD=` contraseña de demostración fuerte
   - `MOVIES_DB_PATH=/data/movies.sqlite`
5. Genera un dominio público desde **Settings → Networking → Public Networking** (la interfaz exacta puede cambiar).
6. Visita `https://TU-DOMINIO/app`, `https://TU-DOMINIO/docs` y `https://TU-DOMINIO/health`.
7. Inicia sesión desde `/app`, crea y modifica una película y comprueba las respuestas en `/docs`.
8. Para evidenciar persistencia, reinicia el servicio y vuelve a consultar `/movies` con un token nuevo.

**Importante:** el archivo SQLite local de Windows NO se sube por seguridad. Railway creará la base vacía en `/data`; deberás registrar tus películas nuevamente.

## CORS

Se ha configurado `CORSMiddleware` con los orígenes locales `http://localhost:5500` y `http://127.0.0.1:5500`. Si alojas el frontend en otro dominio, establece `CORS_ORIGINS=https://tu-frontend.com`. En esta entrega la interfaz se sirve desde el mismo servidor en `/app`, por lo que **no necesitas una petición CORS entre frontend y API**.

## Consideraciones

- Autenticación de **usuario de demostración**, no un sistema de usuarios real.
- JWT válido por 30 minutos. Tras vencer, inicia sesión de nuevo.
- Una única instancia de SQLite para el ejercicio; utiliza PostgreSQL para proyectos que escalen.
- No utilices Render Free con SQLite para demostrar persistencia después de reinicios, porque su filesystem es efímero.
