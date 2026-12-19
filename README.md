# xks

xks.vercel.app - x.com like app with only xnglo fonts, scripts and languages.

- next.js (app router) + typescript
- fonts: xnglo woff2 files from [zawa8/xfont](https://github.com/zawa8/xfont) `xnglofonts/woff2/{38,52}/asc` in `public/fonts` (asc fonts only)
- font picker: family (b e g h j k m o p s t, default h), mod (38/52); saved in localStorage, and in the account when logged in
- login / register: one step, otp by email only (no mobile/sms, so nobody needs a mobile plan); unknown email creates the account
- profile pages: /@handle (name, bio, join date, post count, followers, own posts; email never shown)
- follow / unfollow; home feed has "all" and "following" tabs
- settings: name, handle, bio, font, delete account
- posts: shared public feed in postgres (500 chars, login to post, delete own posts, 20 posts per 10 minutes per user)
- photos: up to 4 jpg/png per post (browser shrinks to max 1600 px / 1.8 MB and re-encodes, which also removes exif/gps data; server checks real file bytes). photo bytes are stored in postgres (`images` table, served by `/api/images/[id]` with long cache). a post can be photo-only. photos not attached to a post are deleted after 1 hour. note: neon free plan has limited storage - if photos grow, move them to vercel blob

## stack on vercel

| need | service | env vars |
| --- | --- | --- |
| database | neon postgres (vercel marketplace) | `DATABASE_URL` (set by the integration) |
| email otp | resend | `RESEND_API_KEY`, `RESEND_FROM` |
| otp hashing | - | `OTP_SECRET` (`openssl rand -hex 32`) |

tables are created automatically on every build (`scripts/migrate.mjs`, idempotent) or run `npm run db:migrate`.

notes:
- resend only sends to arbitrary addresses from a verified domain (vercel.app subdomains cannot be verified)
- without provider keys, in development the code is printed in the server log; in production sending fails

## dev

```
cp .env.example .env.local   # fill DATABASE_URL at least
npm install
npm run db:migrate
npm run dev
```

## security

- otp: 6 digits, hmac-hashed in db, 10 minutes, 5 tries, max 3 codes per 10 minutes per email, 30 seconds between codes
- session: random token in httpOnly cookie, only its sha-256 stored in db, 30 days
- api only accepts `application/json` bodies
