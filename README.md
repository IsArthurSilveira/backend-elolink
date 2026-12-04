# EloLink API

## Local setup

1. Install the API dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set the values locally:
   - `SUPABASE_URL`: URL of the Supabase project used by this API.
   - `SUPABASE_SECRET_KEY`: privileged server-side key. Never expose it to the browser or commit it.
   - `JWT_SECRET`: random secret with at least 32 characters.
   - `PORT`: defaults to `3001` so it does not conflict with the Vite frontend.
   - `CORS_ORIGIN`: comma-separated allowed frontend origins; defaults to `http://localhost:3000`.
3. Before enabling matchmaking, review and apply `migrations/001_match_integrity.sql`, then `migrations/002_atomic_matchmaking.sql` in the intended database. The first creates unique indexes and deliberately stops if duplicate interests, matches, or event registrations need manual resolution. The second installs the transaction-safe interest/match/conversation operation and must be applied after the first.
4. To enable posts, apply `migrations/003_posts.sql`. Then run `seeds/demo_data.sql` to add or refresh the fictional demo records, including posts, matches, and conversations.
5. Start the API with `npm run dev`.

## Demo data

For local development or a disposable test project, run `seeds/demo_data.sql` in the Supabase SQL Editor after applying the required migrations. The script inserts fictional users, profiles, events, posts, matches, and related records; it is safe to run again. All demo accounts use `EloLinkDemo2026!`:

- `ana.costa@example.com` and `bruno.lima@example.com` (startups)
- `marina.alves@example.com` and `caio.mendes@example.com` (investors)

Do not run this seed against production.

Posts are available at `GET /api/posts` and `GET /api/posts/:id`; authenticated users can create posts with `POST /api/posts`. Owners and admins can update (`PATCH /api/posts/:id`) and delete (`DELETE /api/posts/:id`) posts.

The browser app connects to this API for authentication and supported data; it does not connect to Supabase directly.

The existing Jest suite calls Supabase-backed endpoints. Run it only against an isolated test project or a disposable staging database, never against production data.
