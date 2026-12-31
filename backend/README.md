# PhishGuard backend

Node.js 20.19+ / Express / MongoDB REST API. The scanners are deterministic, rule-based heuristics—not AI, reputation checks, or proof that content is safe. Submitted URLs are parsed as text only and are **never fetched**.

## Run locally

1. Install Node.js 20.19+ and start MongoDB.
2. From `backend/`, run `npm install`.
3. Copy `.env.example` to `.env`; set a random `JWT_SECRET` of at least 32 characters and check `MONGODB_URI` and `CLIENT_ORIGIN`.
4. Run `npm run dev` (or `npm start`). The API listens on port 5000 by default.
5. Run `npm run seed` once to add the published awareness guides and starter quiz.
6. Run `npm test` for the scanner and API middleware tests.

The frontend must send credentials (`credentials: "include"` / `withCredentials: true`) for cookie sessions. Cookie-authenticated state-changing requests require the readable `phishguard_csrf` cookie copied into the `X-CSRF-Token` header. Bearer JWT authentication is also accepted for API clients; protect bearer tokens as secrets. In production, use HTTPS, `COOKIE_SECURE=true`, a strong unique JWT secret, and an exact trusted `CLIENT_ORIGIN`.

## Admin bootstrap

There is no public admin registration. For a one-time bootstrap, set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 14 characters), `ADMIN_BOOTSTRAP_KEY`, and `BOOTSTRAP_KEY_CONFIRM` to the same out-of-band secret in the process environment, then run `npm run bootstrap:admin`. Do not put these secrets in source control or command-line arguments. The script creates an admin only if that email does not already exist, marks it verified, and never promotes or changes an existing account.

Email verification and password-reset tokens are random, stored only as SHA-256 hashes, short-lived, and sent only through configured SMTP. Without SMTP, local development accepts the requests but does not print or return links or tokens, and unverified users can sign in only outside production. Set `SMTP_*`, `MAIL_FROM`, and `APP_BASE_URL` to exercise verification and reset flows. The API never returns passwords, password hashes, reset tokens, or verification tokens.

## API

All routes are prefixed with `/api`. JSON errors use `{ "error": "..." }`; validation errors also include `details`.

| Route | Access | Purpose |
|---|---|---|
| `GET /api/health` | Public | Health check |
| `POST /auth/register` | Public | `{name,email,password}`; creates a regular user |
| `POST /auth/login` | Public | `{email,password}`; sets secure httpOnly session cookie |
| `POST /auth/logout` | Public | Clears session cookies |
| `GET /auth/me` | User | Current account |
| `POST /auth/verify-email` | Public | `{token}` from emailed verification link |
| `POST /auth/resend-verification` | Public | `{email}`; generic response |
| `POST /auth/forgot-password` | Public | `{email}`; generic response |
| `POST /auth/reset-password` | Public | `{token,password}` |
| `POST /scans/url`, `/scans/email`, `/scans/sms` | User | `{input}`; scans and saves an owned history record |
| `GET /user/profile`, `PATCH /user/profile` | User | Read/update name |
| `GET /user/scans`, `GET /user/scans/:id` | User | Own history, search/filter, short content previews, and a full owner-scoped detail record |
| `DELETE /user/scans/:id`, `DELETE /user/scans` | User | Delete one own scan or clear own history |
| `GET /user/dashboard` | User | Scan and quiz aggregates |
| `GET /learning/articles`, `/learning/articles/:id` | Public | Published awareness articles |
| `GET /learning/quizzes`, `/learning/quizzes/:id` | Public | Published quizzes (answer keys are never exposed) |
| `POST /learning/quizzes/:id/submit` | User | `{questionId,answer}` for a randomized one-question challenge, or `{answers:[{questionId,selectedOption}]}` for a full quiz; saves a quiz attempt |
| `GET /learning/quiz-progress` | User | Own quiz attempts |
| `/admin/overview`, `/admin/users`, `/admin/articles`, `/admin/quizzes`, `/admin/scans`, `/admin/reports`, `/admin/audit-logs` | Admin | Protected administrative views, analytics, audit activity, and content management |
| `PATCH /admin/users/:id/status` | Admin | `{active:boolean}`; cannot deactivate own account |
| `POST/PATCH/DELETE /admin/articles[/:id]` | Admin | Awareness article CRUD |
| `POST/PATCH/DELETE /admin/quizzes[/:id]` | Admin | Quiz and question CRUD |

Scan response: `{type,score,category,reasons,recommendations,indicators,createdAt,id}`. Scores are deterministic weighted indicator points, capped at 100; categories are `safe` (0–29), `suspicious` (30–59), and `phishing` (60–100). A `safe` result only means the configured heuristic did not find enough indicators. User history queries always scope by the authenticated user; administrator endpoints require the `admin` database role.
