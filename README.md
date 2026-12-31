<<<<<<< HEAD
# PhishGuard

PhishGuard is a defensive, educational phishing-awareness platform. URL and message analyses use explainable deterministic rules; submitted URLs are parsed as text and are never visited. Results are signals to review, not a guarantee of safety.

## Requirements

- Node.js 20.19 or newer
- MongoDB
- SMTP credentials to exercise production email verification and password-reset links

## Start the application

1. In `backend/`, run `npm install`, copy `.env.example` to `.env`, set a unique `JWT_SECRET` (at least 32 characters), and configure MongoDB and the frontend origin.
2. In `backend/`, run `npm run seed` once to add the starter awareness guides and quiz, then run `npm run dev`.
3. In `frontend/`, run `npm install` and `npm run dev`.
4. Open `http://localhost:5173`. The frontend uses `http://localhost:5000/api` by default; override it with `VITE_API_URL` if needed.
5. To create the first administrator, use the protected one-time `npm run bootstrap:admin` flow documented in [backend/README.md](./backend/README.md). Public registration never grants an admin role.

Run backend tests with `cd backend; npm test` and create a frontend production bundle with `cd frontend; npm run build`.

## Security boundaries

- Analysis is rule-based and does not fetch submitted URLs.
- Authentication uses bcrypt-hashed passwords and JWTs in secure, httpOnly cookies with CSRF protection for state-changing cookie requests.
- Scan history is user-scoped. Avoid submitting credentials, one-time codes, or unnecessary personal information.
- Reputation lookup and external AI classification are not configured or claimed.

See [backend/README.md](./backend/README.md) and [frontend/README.md](./frontend/README.md) for API, environment, and run details.
=======
# Phishing-Detection-and-Cyber-Awareness-Platform
>>>>>>> ca3154af3bed0ea77ba265e67e21dfec64e6fccc
