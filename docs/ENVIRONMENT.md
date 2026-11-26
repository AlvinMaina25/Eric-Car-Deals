# Environment variables

| Variable                        | Where                                  | Secret? |
| ------------------------------- | -------------------------------------- | ------- |
| `VITE_SUPABASE_URL`             | browser + server                       | no      |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | browser + server                       | no      |
| `SUPABASE_URL`                  | server (falls back to the VITE_ value) | no      |
| `SUPABASE_PUBLISHABLE_KEY`      | server (falls back to the VITE_ value) | no      |
| `SUPABASE_SERVICE_ROLE_KEY`     | server only (payments, admin work)     | **YES** |

`src/lib/server-env.ts` fills the two server values from the VITE_ ones, so only
the service role key has to be set separately.

## New machine

Copy `.env.example` to `.env`, fill in the values, restart `npm run dev`.

## Hosting

Add the variables in the host's environment settings (Lovable Cloud, Cloudflare
Workers -> Settings -> Variables and Secrets, etc.). Mark the service role key as a
secret. Redeploy after changing them.

## Edge Function secrets (emails) are separate

`RESEND_API_KEY`, `WEBHOOK_SECRET`, `NOTIFY_TO`, `NOTIFY_FROM`, `SITE_URL` live in
Supabase (`npx supabase secrets set ...`), not in `.env`. See docs/EMAIL-NOTIFICATIONS.md.
