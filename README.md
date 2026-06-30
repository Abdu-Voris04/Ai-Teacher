🎓 AI Teacher — Smart Study Assistant


O'zbekcha tavsif quyida / English description below

 ENGLISH

What is this project?

AI Teacher is an AI-powered study platform for students. Students upload study materials (PDF, DOCX, PPTX, TXT) and the system automatically generates summaries, quizzes, flashcards, an AI tutor chat, and personalized study plans.

Tech Stack


Backend: Django + Django REST Framework, JWT auth
Frontend: Next.js 14 + TypeScript + Tailwind CSS
Database: PostgreSQL
Background jobs: Celery + Redis
AI: OpenAI (gpt-4o-mini) or Anthropic (Claude), configurable via AI_PROVIDER
Storage: Local disk or AWS S3-compatible storage


Running the project

With Docker (recommended):

bashcp .env.example .env
# edit .env — set SECRET_KEY and your AI API key
docker-compose up --build

Then open http://localhost:3000.

Without Docker: you need 5 services running simultaneously, each in its own terminal:


PostgreSQL
Redis (or Memurai on Windows)
Django backend (python manage.py runserver)
Celery worker (celery -A config worker --loglevel=info --pool=solo)
Next.js frontend (npm run dev)


An OpenAI or Anthropic API key is required for AI features (quiz/flashcard/chat/plan generation) to work. Document upload and the rest of the UI work fine without one.

Key environment variables (backend/.env)

envSECRET_KEY=any-random-long-string
DEBUG=True
DATABASE_URL=postgres://user:password@localhost:5432/dbname
REDIS_URL=redis://localhost:6379/0
ALLOWED_HOSTS=*
FRONTEND_URL=http://localhost:3000

AI_PROVIDER=openai          # or: anthropic
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...

Project structure

backend/
  apps/
    users/          → auth, registration, profile
    documents/       → file upload, text extraction
    ai_analysis/     → AI-generated summaries/concepts
    quizzes/         → quiz generation & grading
    flashcards/      → spaced-repetition flashcards
    chats/           → AI tutor chat
    study_plans/     → personalized study plans
    analytics/       → dashboard stats
  config/             → Django settings, Celery config
  utils/              → AI service abstraction, text extraction

frontend/
  src/app/
    auth/             → login, register, password reset
    dashboard/        → main app pages (documents, quiz, flashcards, chat, planner, analytics, settings)
  src/components/     → shared UI components
  src/hooks/          → React Query data hooks
  src/lib/            → API client

Documentation
----------------------------------------------------------------
🇺🇿 O'ZBEK TILIDA

Bu loyiha nima haqida?

AI Teacher — talabalar uchun mo'ljallangan, sun'iy intellekt (AI) yordamida o'qishni osonlashtiruvchi veb-platforma. Talaba o'z o'quv materiallarini (PDF, Word, PowerPoint, oddiy matn fayl) yuklaydi, va tizim avtomatik ravishda:


📝 Qisqa va batafsil xulosalar tuzadi
🧠 Test va savollar generatsiya qiladi (ko'p variantli, to'g'ri/noto'g'ri, bo'sh joy to'ldirish)
🗂️ Flashcard (eslab qolish kartochkalari) yaratadi — spaced repetition (oraliq takrorlash) usuli bilan
💬 AI o'qituvchi bilan suhbat orqali tushunmagan joylarni tushuntiradi
📅 Shaxsiy o'quv rejasi tuzadi (kunlik, haftalik, imtihonga tayyorgarlik)
📊 Statistika va progress ko'rsatadi (qancha test yechgan, qancha ball olgan va h.k.)


Ya'ni — bu sizning shaxsiy AI repetitoringiz, istalgan fan bo'yicha.

Loyiha qanday qurilgan?

QismTexnologiyaVazifasiBackendDjango + Django REST FrameworkAPI, ma'lumotlar bazasi mantig'iFrontendNext.js + TypeScript + Tailwind CSSFoydalanuvchi ko'radigan saytMa'lumotlar bazasiPostgreSQLFoydalanuvchilar, hujjatlar, testlar saqlanadiFon vazifalarCelery + RedisFayl qayta ishlash, AI so'rovlari fonda bajariladiAIOpenAI yoki Anthropic (Claude)Matnni tahlil qilish, test va savollar yaratishFayl saqlashLokal disk yoki AWS S3Yuklangan hujjatlar saqlanadi

Loyihani ishga tushirish uchun nima kerak?

Albatta quyidagilar bir vaqtda ishlab turishi kerak (har biri alohida terminalda):


PostgreSQL — ma'lumotlar bazasi
Redis yoki Memurai (Windows uchun) — Celery uchun
Django backend — python manage.py runserver
Celery worker — celery -A config worker --loglevel=info --pool=solo
Next.js frontend — npm run dev


Va albatta — OpenAI yoki Anthropic API kaliti, aks holda AI funksiyalari (test, flashcard, chat, reja) ishlamaydi. Hujjat yuklash va saytni ko'rib chiqish AI kalitisiz ham ishlaydi.

Asosiy sozlash fayli

backend/.env faylida quyidagilar bo'lishi shart:

envSECRET_KEY=ixtiyoriy-uzun-tasodifiy-matn
DEBUG=True
DATABASE_URL=postgres://foydalanuvchi:parol@localhost:5432/baza_nomi
REDIS_URL=redis://localhost:6379/0
ALLOWED_HOSTS=*
FRONTEND_URL=http://localhost:3000

# AI uchun (ikkisidan birini tanlang):
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...

# yoki
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...

Loyihaning asosiy bo'limlari


backend/apps/users/ — ro'yxatdan o'tish, login, profil
backend/apps/documents/ — fayl yuklash va matn chiqarib olish
backend/apps/ai_analysis/ — AI orqali hujjatni tahlil qilish
backend/apps/quizzes/ — test generatsiya qilish va yechish
backend/apps/flashcards/ — eslab qolish kartochkalari
backend/apps/chats/ — AI o'qituvchi bilan suhbat
backend/apps/study_plans/ — o'quv rejasi generatsiya qilish
backend/apps/analytics/ — statistika va progress
frontend/src/app/dashboard/ — saytning asosiy sahifalari


Eslatma

Bu loyiha Docker bilan ham, Docker'siz ham ishga tushirilishi mumkin. Docker bo'lsa — bitta buyruq bilan (docker-compose up --build) hammasi avtomatik ishga tushadi. Docker'siz bo'lsa — har bir xizmatni (PostgreSQL, Redis, Django, Celery, Next.js) qo'lda, alohida-alohida ishga tushirish kerak.

Full deployment guide: see docs/DEPLOYMENT.md
API docs (once backend is running): http://localhost:8000/api/docs/
