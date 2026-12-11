# MarketPulse — B2B Revenue Intelligence

This repository implements the initial MERN foundation described in [IMPLEMENTION.md](IMPLEMENTION.md). It is **not yet the complete application**.

## Local prerequisites
- Node.js 20+ and npm
- Local MongoDB server or MongoDB Atlas cluster

## Run
```bash
npm install
cp .env.example backend/.env
# Edit backend/.env, particularly MONGO_URI and a secure 32+-character JWT_SECRET.
npm run dev
```

On Windows PowerShell, run `Copy-Item .env.example backend/.env` instead of `cp`. Open http://localhost:5173. API health: http://localhost:5000/api/health.

Optionally set `VITE_API_URL` in `frontend/.env` to point the frontend to a different API server.

## Tests and build
```bash
npm test
npm run build
```

## Included in this foundation
- React/Vite responsive application with login/register and authenticated navigation.
- MongoDB/Mongoose data models for all nine required collections.
- Express REST APIs for user roles, companies, contacts, leads, activities, campaigns, tasks, notifications, and dashboard summary.
- Basic role permissions, JWT and bcrypt passwords, Socket.IO delivery, and persistence-backed dashboard.
- Rule-based intent scoring and initial scoring unit tests.
- Company listings and details, dashboard charts, and initial CRUD forms.

## Limitations and next steps
- Public signup grants Admin to the first account only. **Do not deploy with open registration until secure bootstrap and invitation provisioning are implemented.**
- The ERP demonstration website and secure public activity collection are not built yet; activity recording is authenticated.
- Generic frontend forms still require MongoDB IDs instead of relational dropdowns. Several edit/delete flows do not have user interfaces yet.
- Campaign analytics, scheduling, notifications for deadlines/targets and all six analytics charts are incomplete.
- Intent event IDs are unique, but concurrent event processing needs stronger atomic scoring/notification guarantees.
- Dashboard authorization and endpoint permission matrix need comprehensive testing and hardening.
- Full integration tests, Postman collection, deployment, presentation and demo video are not yet delivered.

See [docs/DATABASE.md](docs/DATABASE.md), [ARCHITECHTURE.MD](ARCHITECHTURE.MD), and [IMPLEMENTION.md](IMPLEMENTION.md).
