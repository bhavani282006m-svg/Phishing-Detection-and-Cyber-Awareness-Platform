# PhishGuard frontend

Responsive React + Vite frontend for the PhishGuard MERN application.

## Run locally

```bash
npm install
npm run dev
```

Create an optional `.env` file to point to a different API:

```env
VITE_API_URL=http://localhost:5000/api
```

The default API base is `http://localhost:5000/api`. Requests include credentials for cookie-based sessions. Run the backend with CORS configured to accept the Vite origin and credentials.

## Production build

```bash
npm run build
npm run preview
```

The interface uses the backend routes under `/auth`, `/scans`, `/user`, `/learning`, and `/admin`. Scanner results are presented as rule-based analysis and URLs are never opened by the frontend. A low-risk result is not a guarantee of safety.
