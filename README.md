# SupaChefs web

Marketing site for SupaChefs (Next.js App Router, Tailwind 4). Page content comes from the Laravel
CMS API; the chef application form posts to the same API.

## Setup

```bash
cp .env.example .env.local   # fill every value, see below
npm install
npm run dev
```

The server checks the environment when it starts (`src/instrumentation.ts`) and stops with a message
listing every missing or invalid variable. `next dev` therefore needs a complete `.env.local`.

| Variable | Used for |
| --- | --- |
| `API_BASE_URL` | Laravel API origin. Required for any production build, also used for `next/image` hosts (`*.supachefs.com` CDN hosts are allowed too, see `next.config.ts`). |
| `SITE_SERVER_SECRET` | Sent as `X-Site-Secret` on every API call. |
| `SITE_REVALIDATE_SECRET` | Protects `POST /api/revalidate`. |
| `SITE_PREVIEW_TOKEN` | Signs preview links and authorises draft reads. |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL, sitemap, metadata. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile on the chef form. |
| `CMS_FIXTURES` | `1` reads `src/lib/cms/fixtures` instead of the API (dev, tests). |
| `CMS_FIXTURES_IN_PROD` | Must also be `1` for a production build to accept fixtures. Only the e2e config sets it. |

## Content and caching

Pages are static and tagged (`page:<slug>`, `faqs`, `settings`, `legal`). The CMS refreshes them by
calling:

```
POST /api/revalidate
x-revalidate-secret: <SITE_REVALIDATE_SECRET>
{ "tags": ["page:home", "faqs"] }
```

**Preview link:** `/api/draft?slug=<slug>&exp=<unix seconds>&sig=<hex>` where `sig` is the hex
HMAC-SHA256 of `"<slug>|<exp>"` keyed with `SITE_PREVIEW_TOKEN`. It turns draft mode on for every page
in that browser; `/api/draft?exit=1` turns it off.


### Admin contract: become-a-chef "apply" section

The form intro on `/become-a-chef` is a `rich_text` section with key `apply` on the `become-a-chef` page (see
`website-plan/CONTRACT.md`). Data: `{ eyebrow, title, paragraphs[], image_url }`. In the Laravel admin it is the
"Story text" block on the Become a Chef page, with a photo upload; fresh installs seed it and the
`add_apply_section_to_become_a_chef` migration adds it to existing databases. `image_url` is optional: `null` or
missing falls back to the bundled `/images/trust-and-safety.jpg`. The photo must be on a host allowed in
`next.config.ts`. Draft content, including the photo, shows in preview (`/api/draft`) and goes live with the
page's `page:become-a-chef` revalidation.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm test        # unit tests (vitest)
npm run e2e     # builds the app with fixtures and a mock API, then runs Playwright
```

CI (`.github/workflows/ci.yml`) runs all four.

## Deploying

- Response headers are set in `next.config.ts` (CSP: `frame-ancestors 'self'`, `base-uri`, `object-src`,
  and `script-src` limited to this site plus `challenges.cloudflare.com` for Turnstile; plus `nosniff` and
  `Referrer-Policy`). Add the CMS admin origin to `frame-ancestors`
  if the admin embeds previews. Set HSTS at the host or CDN.
- The chef form forwards the visitor's IP to the API as `X-Client-IP` for the per-IP limit: the
  rightmost `X-Forwarded-For` entry (the one the host's proxy appends; the leftmost is whatever the
  browser sent). If the host or a CDN sets its own client-IP header (e.g. `cf-connecting-ip`,
  `x-real-ip`), name it in `CLIENT_IP_HEADER` and it is used instead.

### Hostinger (Node.js web app, supachefs.com)

The site runs as a Node.js app, not static files: `/api/revalidate`, `/api/draft` and tag-based ISR need
the server. Only `supachefs.com` moves; `waitlist.supachefs.com` stays on its PHP/HTML site.

1. hPanel → Websites → Add website → Node.js Apps → import this GitHub repo (branch `main`).
2. Framework Next.js, **Node.js 22**, build command `npm run build`, start command `npm start`
   (Hostinger sets `PORT`; `next start` reads it).
3. Environment variables: every row in the table above except the two `CMS_FIXTURES*` ones, which must
   stay unset. `API_BASE_URL` must be the production Laravel API origin (build fails without it) and
   `NEXT_PUBLIC_SITE_URL` must be `https://supachefs.com`. Public vars are inlined at build time, so
   redeploy after changing them.
4. Domains: attach `supachefs.com` to the Node.js app and enable SSL. Remove the old PHP site for
   `supachefs.com` first (its `public_html` is what returns the 403). Do not touch the
   `waitlist.supachefs.com` site.
5. Point the CMS `SITE_*` secrets and its revalidate webhook at `https://supachefs.com/api/revalidate`.
