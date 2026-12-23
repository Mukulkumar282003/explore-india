# Explore India — Live Deployment Guide

Project folders: `frontend/` (static HTML/CSS/JS) and `backend/` (FastAPI).

## Important before publishing
- Keep this folder structure; do not upload only the contents of `frontend/` to the backend service.
- The frontend is configured to call `https://explore-india-api.onrender.com` when hosted, and `http://127.0.0.1:8000` locally.
- If your hosting provider assigns a different API URL, set `window.EXPLORE_INDIA_API` before `js/api.js` in every HTML page, or update the default in `frontend/js/api.js`.
- Do not commit `.env`, passwords, database URLs, or secret keys.

## 1. Backend + database (Render)
1. Push this project to a GitHub repository.
2. In Render choose **New → Blueprint**, connect the repository, and let Render read `render.yaml`.
3. The blueprint creates the FastAPI service and a managed PostgreSQL database. Review the database plan/pricing shown by Render before confirming.
4. Wait for the service deploy to finish. Test `https://explore-india-api.onrender.com/api/health` and `/docs`.
5. If you choose a different service name/URL, update the frontend API base URL and redeploy Vercel.

## 2. Frontend (Vercel)
1. In Vercel choose **Add New → Project** and import the same GitHub repository.
2. Set **Root Directory** to `frontend` and Framework Preset to **Other**. No build command is needed; output directory is `.`.
3. Deploy. The suggested CORS origin in `render.yaml` assumes the default domain `https://explore-india.vercel.app`. If Vercel gives another domain, add that exact origin to the Render service's `CORS_ORIGINS` environment variable (comma-separated), then redeploy the backend.

## 3. Verify
- Open the frontend URL and check destinations/packages load.
- Register a test account, log in, view profile, calculate a booking estimate, and submit a test booking.
- Check backend `/docs` and `/api/health`.
- Configure a custom domain only after the default domains work.

## Local run
Backend: `cd backend`, create/activate a virtual environment, `pip install -r requirements.txt`, then `uvicorn main:app --reload --port 8000`.
Frontend: `cd frontend`, then `python serve.py`; open `http://localhost:5500`.

## Hosting notes
- Render free web services may sleep when idle; the first request can take time to wake. Review current plan limits before choosing a database/service plan.
- PostgreSQL is provisioned as a managed database in the blueprint; verify its current price and retention policy in Render before creating it.
- This project does not process payments. Booking status is pending/unpaid. Do not advertise payment as enabled until a payment gateway is integrated and verified.
- Replace sample reviews/contact details and verify all destination imagery and package prices before public launch.
