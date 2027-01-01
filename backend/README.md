# Backend API

NestJS + TypeScript service.

## Local setup
1. Install Node.js 22 or newer.
2. Copy `.env.example` to `.env` and configure private values.
3. Run `npm install`.
4. Apply `database/schema.sql` to a new PostgreSQL database.
5. Set a unique `JWT_SECRET` of at least 32 characters.
6. Run `npm run bootstrap:admin` once with secure environment variables:
   `DATABASE_URL`, `SUPER_ADMIN_USERNAME`, `SUPER_ADMIN_PASSWORD` (14+ characters), `SUPER_ADMIN_FULL_NAME`.
7. Run `npm run start:dev`.

Never commit real credentials, customer exports, card data, or production environment files.

## Authentication and authorization
- `POST /api/auth/login` returns a 15-minute JWT.
- Send it as `Authorization: Bearer <token>` on protected endpoints.
- Login and recovery are rate-limited; API-wide throttling is enabled.
- Password recovery uses one-time random backup codes. The bootstrap command prints 10 codes once; store them offline. Each code works once, and the plaintext is never stored.
- Reset endpoint: `POST /api/auth/recover-password` with `username`, `recoveryCode`, and `newPassword` (minimum 12 characters).
- Passwords use Argon2id.
- Super Admin manages operator/viewer accounts.
- Customer changes and sensitive actions write audit events.

## Current security limitations
This is a development foundation, not production approval. MFA, refresh-token/session revocation, HTTPS/reverse-proxy hardening, login alerting, automated tests, and independent security review remain outstanding. Do not expose publicly or load real customer data before these controls are completed.

## Running the browser interface locally

1. Start the API with the environment variables configured and run `npm run start:dev` from `backend/`.
2. In a second terminal, serve the repository's `frontend/` directory with a static HTTP server, for example `python -m http.server 3000 --directory frontend` from the repository root.
3. Open `http://localhost:3000`. On the login screen, the API address defaults to the same host on port 4000; adjust it if the API uses another address.
4. Set `CORS_ORIGIN` in the backend environment to the exact frontend origin(s), comma-separated. For a LAN phone, include its browser origin, such as `http://192.168.1.20:3000`.

The access token is held in page memory only and is cleared when the page is refreshed or logged out. The frontend login and recovery forms are connected; customer and financial screens are not yet connected to live data.

The customer screen supports authenticated customer creation, live search by name or phone, and customer service IDs for Afghan Pay, Active, Zood Pay, and other providers. IDs can be listed and soft-deactivated; viewer accounts are read-only.

The operations screen supports creating outgoing and incoming transaction drafts through `POST /api/transactions/drafts`. Drafts are listed through `GET /api/transactions/drafts`; selectable counterparties are provided by `GET /api/transactions/counterparties`. Draft creation is audited and does not change customer balances, cash balances, or ledger entries. Posting, voiding, and balance calculations remain disabled until the owner confirms the accounting rules.


## Database migration

After creating the initial schema with `database/schema.sql`, apply migrations in ascending order. For customer profile and receivable balance support, run:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f ../database/migrations/002_customer_profile_and_balances.sql
```

The balance view uses only posted transactions:
`opening_balance + outgoing - incoming`. Draft and voided transactions are excluded.
