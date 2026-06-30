# AI Teacher — Deployment Guide

## Prerequisites
- Docker & Docker Compose installed
- OpenAI or Anthropic API key
- (Optional) AWS S3 compatible bucket for file storage
- Domain name pointing to your server

---

## Quick Start (Local Development)

```bash
# 1. Clone / unzip the project
cd ai-teacher

# 2. Copy and fill environment variables
cp .env.example .env
nano .env   # fill in SECRET_KEY, OPENAI_API_KEY, etc.

# 3. Start everything
docker-compose up --build

# Services:
#   Frontend  →  http://localhost:3000
#   Backend   →  http://localhost:8000
#   API Docs  →  http://localhost:8000/api/docs/
#   Admin     →  http://localhost:8000/admin/
```

---

## Production Deployment

### 1. Server Setup (Ubuntu 22.04)

```bash
sudo apt update && sudo apt install -y docker.io docker-compose-plugin git
sudo usermod -aG docker $USER && newgrp docker
```

### 2. Environment Configuration

```bash
cp .env.example .env
```

Edit `.env` and set:

```env
SECRET_KEY=<generate with: python -c "import secrets; print(secrets.token_urlsafe(50))">
DEBUG=False
ALLOWED_HOSTS=yourdomain.com,www.yourdomain.com
FRONTEND_URL=https://yourdomain.com

DB_PASSWORD=<strong_password>
OPENAI_API_KEY=sk-...          # or ANTHROPIC_API_KEY
AI_PROVIDER=openai             # or: anthropic

# For S3 storage (recommended for production):
USE_S3=True
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_STORAGE_BUCKET_NAME=aiteacher-prod
AWS_S3_ENDPOINT_URL=https://s3.amazonaws.com

# Email (for password reset):
EMAIL_HOST=smtp.gmail.com
EMAIL_HOST_USER=your@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
```

### 3. SSL Certificate (Let's Encrypt)

```bash
sudo apt install certbot
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Copy certs to nginx/ssl/
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem nginx/ssl/
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem nginx/ssl/
```

Update `nginx/nginx.conf` to add HTTPS:

```nginx
server {
    listen 443 ssl;
    server_name yourdomain.com;
    ssl_certificate /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;
    # ... rest of config
}
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$host$request_uri;
}
```

### 4. Build and Launch

```bash
docker-compose up --build -d

# Create Django superuser for admin panel:
docker-compose exec backend python manage.py createsuperuser

# View logs:
docker-compose logs -f backend
docker-compose logs -f celery
```

### 5. Create Initial Migrations

```bash
docker-compose exec backend python manage.py makemigrations
docker-compose exec backend python manage.py migrate
```

---

## Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `SECRET_KEY` | ✅ | Django secret key (50+ chars) |
| `DEBUG` | ✅ | Set `False` in production |
| `ALLOWED_HOSTS` | ✅ | Comma-separated hostnames |
| `DATABASE_URL` | ✅ | Auto-built from DB_* vars |
| `REDIS_URL` | ✅ | Redis connection URL |
| `OPENAI_API_KEY` | ✅* | Required if AI_PROVIDER=openai |
| `ANTHROPIC_API_KEY` | ✅* | Required if AI_PROVIDER=anthropic |
| `AI_PROVIDER` | ✅ | `openai` or `anthropic` |
| `USE_S3` | – | `True` for S3 file storage |
| `AWS_*` | – | Required if USE_S3=True |
| `EMAIL_HOST_USER` | – | For password reset emails |
| `FRONTEND_URL` | ✅ | Used in password reset links |

---

## API Documentation

Once running, interactive Swagger docs are available at:
- Swagger UI: `http://localhost:8000/api/docs/`
- ReDoc: `http://localhost:8000/api/redoc/`

---

## Key API Endpoints

| Method | URL | Description |
|---|---|---|
| POST | `/api/auth/register/` | Register new user |
| POST | `/api/auth/login/` | Login (returns JWT) |
| POST | `/api/auth/token/refresh/` | Refresh access token |
| GET/PATCH | `/api/auth/profile/` | Get / update profile |
| POST | `/api/auth/forgot-password/` | Request password reset |
| POST | `/api/documents/` | Upload document |
| GET | `/api/documents/` | List documents |
| GET | `/api/analysis/{doc_id}/` | Get AI analysis |
| POST | `/api/quizzes/generate/{doc_id}/` | Generate quiz |
| POST | `/api/quizzes/submit/` | Submit quiz answers |
| POST | `/api/flashcards/generate/{doc_id}/` | Generate flashcards |
| POST | `/api/flashcards/review/{card_id}/` | Review a card (SM-2) |
| POST | `/api/chats/` | Create chat session |
| POST | `/api/chats/{id}/send/` | Send message to AI |
| POST | `/api/study-plans/generate/{doc_id}/` | Generate study plan |
| GET | `/api/analytics/dashboard/` | Get dashboard stats |

---

## Upgrading Users to Pro

Via Django admin panel (`/admin/`):
1. Open **Subscriptions → Subscription**
2. Find the user
3. Change `plan` to `pro`, set `expires_at` if needed

---

## Scaling

For higher traffic, increase Celery workers and gunicorn workers in `docker-compose.yml`:

```yaml
# backend service
command: gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 8 --timeout 120

# celery service
command: celery -A config worker --loglevel=info --concurrency=4
```

---

## Troubleshooting

**Document stuck in "processing":**
```bash
docker-compose logs celery
# Check if OPENAI_API_KEY is set correctly
docker-compose exec backend python manage.py shell -c "from utils.ai_service import ai_complete; print(ai_complete('Hello'))"
```

**Database connection errors:**
```bash
docker-compose ps   # ensure db service is healthy
docker-compose restart backend
```

**Frontend can't reach backend:**
- Confirm `NEXT_PUBLIC_API_URL` in `.env` matches your backend URL
- Check nginx proxy config
