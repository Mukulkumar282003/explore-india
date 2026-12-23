# Explore India

Responsive Indian travel discovery and booking website with a static HTML/CSS/JavaScript frontend and FastAPI + SQLAlchemy backend.

- Frontend: `frontend/`
- Backend: `backend/`
- Deployment: see `DEPLOYMENT-HINGLISH.md` and `render.yaml`.
- Local setup and API reference: see this guide and the original development commands below.

## Local development

Backend (Python 3.10+):
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Frontend in another terminal:
```bash
cd frontend
python serve.py
```
Open `http://localhost:5500`. API docs: `http://localhost:8000/docs`.

## Tests
```bash
cd backend
python -m unittest discover -s tests -v
```

## API routes
- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/auth/profile` (login required)
- `GET /api/destinations`, `GET /api/destinations/search?q=`, `GET /api/destinations/{id}`
- `GET /api/packages`
- `POST /api/bookings/estimate`, `POST /api/bookings` (login required)
- `GET /api/bookings/my-bookings` (login required)
- `POST /api/newsletter`, `POST /api/contact`
- `GET /api/health`

No payment gateway is integrated; bookings are recorded as pending/unpaid.
