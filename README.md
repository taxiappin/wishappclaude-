# Wishapp — "Don't search for it. Just wish for it."

Hyper-local wish board: post what you need/sell/offer, people within 10/20/50 km reply with proposals, shortlist several into a group chat. Every post has an expiry date.

**Stack:** Node 22 + Express 5 + SQLite (better-sqlite3) + zod + JWT httpOnly cookie + `ws` realtime · React 19 + Vite + Tailwind v4 + shadcn/ui + React Router (see DESIGN.md).

## Run
    cd backend  && cp .env.example .env && npm i && npm run dev     # :4000
    cd frontend && npm i && npm run dev                              # :5173 (proxies /api, /ws)
    cd backend && npm test
Images: stored on disk in `UPLOAD_DIR` (default `data/uploads`, mount it as a volume; swap to S3 for multi-server). JPEG/PNG/WebP only, verified by content, re-encoded to WebP (EXIF/GPS stripped, max 1600px), 5 MB x 4 per wish, deleted with the post.
Production: `docker build -t wishapp . && docker run -p 4000:4000 -e JWT_SECRET=<32+ chars> -v wishdata:/app/backend/data wishapp`
Make an admin: `sqlite3 backend/data/wishapp.db "UPDATE users SET role='admin' WHERE email='you@x.com'"`.

## Two front-ends (compare, then keep one)
- `frontend/`: shadcn/ui + Tailwind (port 5173). `frontend-mui/`: Material 3 look on MUI (port 5174, `npm run dev`).
- Both talk to the same backend. In production the backend serves `frontend/dist` by default; set `FRONTEND_DIST=../frontend-mui/dist` to serve the MUI build instead.

## Behaviour
- **Feed** = active, unexpired posts where distance ≤ min(post radius, your radius), filtered by your saved topics.
- **Expiry** — expired posts are hidden from every query instantly; a job hard-deletes them after `EXPIRED_RETENTION_DAYS` (default 30). Set that with your lawyer (IT Rules record-keeping); don't promise "deleted" in the UI copy.
- **Donations** go to `pending_review`; an admin approves (`/api/admin`).
- **Payments (Razorpay):** set `RAZORPAY_KEY_ID/KEY_SECRET/WEBHOOK_SECRET`. Flow: server creates an order -> Razorpay Checkout in the browser -> server verifies the checkout signature, and the signed webhook (`payment.captured`/`payment.failed` -> `/api/payments/webhook`) settles it too. Amounts are checked against the order; settlement is idempotent; the browser can never credit money. With no keys, dev uses a mock gateway; in production with no keys donations are disabled (503).
- **Reports**: 3 reports auto-hide a post for admin review.

## Email & notifications
- Set `SMTP_URL` + `MAIL_FROM` + `APP_URL` (see `backend/.env.example`). Without `SMTP_URL`, emails are printed to the server console (dev).
- Posting, proposals, chat messages and donating require a verified email. Verify links last 48 h, reset links 1 h; both are single-use and stored hashed. Resetting a password logs out every other device.
- In-app bell (realtime) for proposals, chat invites/messages, donations and moderation decisions. Emails: always for proposals/invites/donations/reviews; for chat messages only when the user is offline, max one per 15 min. Users can opt out in Profile.

## Browser push
`cd backend && npx web-push generate-vapid-keys`, put them in `.env` (`VAPID_PUBLIC_KEY/PRIVATE_KEY`). Users enable it per device in Profile. A push is sent only when the user has no open Wishapp tab; dead subscriptions are pruned automatically. Needs HTTPS in production (localhost is fine for dev).

## Before real launch (not done here)
1. Razorpay is coded but untested against the live API (this sandbox can't reach it): run a test-mode donation end-to-end, then complete KYC and get the fundraising/legal review (payouts to the requester, refunds, 80G/receipts, FCRA if any foreign money).
2. Phone verification (needs an SMS provider); S3 for images.
3. Move SQLite → PostgreSQL + PostGIS when traffic grows (feed query is the only geo hot spot); put WS behind Redis pub/sub for >1 instance.
4. Admin UI (API exists), privacy policy/terms, DPDP Act consent, moderation tooling.


## Discover, bookings and demo data

- **Discover → "I can serve"** lists open requests near you (never your own) on a map and list, with category and text filters and a "matches my services" filter. `GET /api/posts?all=1&intent=request&notMine=1`.
- **Discover → "Book nearby"** lists providers within your radius with their services, prices, rating and online status. `GET /api/discover/providers?category=&q=&online=1`.
- **Bookings** (`/api/bookings`): the customer requests a service for a time (30 minutes to 60 days ahead). The provider accepts or declines (two accepted jobs cannot start within an hour of each other), marks it done, and the customer rates it. Either side can cancel a live booking. Every step notifies the other person. Ratings count toward the provider's public rating. Payment is between the two people: Wishapp does not take money for bookings.
- **Direct chat:** `POST /api/chats/direct { userId }` opens (or re-opens) a one-to-one chat.
- **Services** now have a category, a price and a unit (job, hour or day): `/api/users/me/services`.
- **Demo data with images:** `cd backend && npm run seed` creates 11 people, 21 wishes with illustrated cover images, services, proposals, chats and bookings. Sign in as `asha@wishapp.demo` / `password123`. The images are generated drawings (see `scripts/art.js`), not photographs. Real users upload their own photos.
