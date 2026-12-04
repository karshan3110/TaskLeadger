# Deployment Guide

## Separated Client-Server Deployment

### Backend (`server/`)
- Build: `npm --workspace=@taskledger/server run build`
- Migrate: `npm --workspace=@taskledger/server run db:deploy`
- Start: `npm --workspace=@taskledger/server run start`
- Required env (`server/.env`): `NODE_ENV=production`, `PORT=5000`, `CLIENT_ORIGIN`, `DATABASE_URL` (SSL), `SESSION_SECRET` (32+ chars), `SESSION_TTL_HOURS=8`.

### Frontend (`client/`)
- Build: `npm --workspace=@taskledger/client run build`
- Output: Static SPA in `client/dist/` served via CDN/Nginx/Vercel with `VITE_API_BASE_URL` pointing to the backend `/api/v1` origin.
