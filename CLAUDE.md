# CLAUDE.md - hand-over notes for zawa8/xks (xks.vercel.app)

x.com like social app with only xnglo fonts/scripts/languages. owner: zawa8. chat language of the owner: self-made romanised hindi scheme (lowercase; j->z, q->k, v->w; see his saved preferences) - app texts are plain lowercase english.

## stack
- next.js 15 (app router) + typescript, no orm. postgres through `pg` (`lib/db.ts`, tagged template `query<T>\`...\`` - values are always parameters).
- vercel: git push to `main` deploys by itself. database = neon (vercel marketplace, sets `DATABASE_URL`).
- schema: `db/schema.sql` (idempotent). `scripts/migrate.mjs` runs before `next build` (skipped when no database url), or `npm run db:migrate`.

## env vars (vercel > project > settings)
`DATABASE_URL`, `OTP_SECRET` (long random), `RESEND_API_KEY`, `RESEND_FROM`. see `.env.example`. never commit secrets.

## what exists
- login/register = email otp only (resend). 6 digits, hmac-hashed with `OTP_SECRET`, 10 min, 5 tries, max 3 codes per 10 min, 30 s between codes (`lib/otp.ts`). mobile/sms login was removed on purpose (owner does not want dependency on mobile recharge). `users.phone` and `users.font_variant` columns are unused.
- session: random token in httpOnly cookie `xks_session`, only sha-256 in db (`lib/auth.ts`). all json apis require `content-type: application/json` (`lib/http.ts`).
- posts: public feed, 500 chars, cursor paging by id (20/page), 20 posts per 10 min per user (`app/api/posts`).
- profiles: `/@handle` (`app/[handle]/page.tsx`, `app/api/users/[handle]`), email never shown. follow/unfollow + counts, home tabs "all" / "following" (following = followed users + own posts).
- photos: up to 4 jpg/png per post. `lib/image.ts` (browser: resize to max 1600 px, re-encode jpeg/png <= 1.8 MB, strips exif) -> `POST /api/images` (raw body, needs header `x-requested-with: xks`, checks magic bytes, 30 uploads/10 min) -> id -> `POST /api/posts` with `imageIds`. bytes are in table `images` (bytea), served by `GET /api/images/[id]` only when attached to a post (immutable cache, nosniff). unattached uploads are deleted after 1 h. photo-only posts are allowed (`posts_body_check` is now `<= 500`). if storage grows, move to vercel blob (needs `BLOB_READ_WRITE_TOKEN`).
- settings: name, handle, bio, font, delete account.
- fonts: xnglo asc fonts only, copied from zawa8/xfont `xnglofonts/woff2/{38,52}/asc` into `public/fonts`. letters b e g h j k m o p s t, "mod" 38/52 (api/db field is still called `size`). default = xh 38. choice is saved in localStorage and in the account.

## known limits / todo
- resend sender `onboarding@resend.dev` sends only to the resend owner's email. other users can login only after a verified domain is added in resend and `RESEND_FROM` is changed (owner postponed buying domain).
- todo ideas: likes, replies, gif/webp + video, alt text for photos, rate limits in redis (upstash), followers/following lists, change email.

## working in the claude.ai sandbox (gotchas)
- the sandbox folder is reset between tasks: commit + push often. no access to vercel api (network allowlist cannot be changed on personal plan) - owner changes vercel settings by hand, you push to github.
- github token: ask the owner for a short lived fine-grained token (repo contents read/write) each session. never save it in files or memory; remind him to delete it at the end.
- local test (postgres must be reinstalled in every new task): `apt-get install -y postgresql`, `pg_ctlcluster 16 main start`, create user/db `xks`, `DATABASE_URL=postgres://xks:xks@127.0.0.1:5432/xks`, `npm run db:migrate`, `next dev`. in development the otp is printed in the server log as `[dev otp] email: code`. test with curl cookie jars.
- background processes die when a tool call ends: start the server and run the tests in the same command. do not `pkill` in the same shell before later commands.
- next 15: route `params` are promises. `npx tsc --noEmit` and `next build` must pass before push.
