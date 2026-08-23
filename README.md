# MemoraVoice AI

MemoraVoice AI is a mobile-first, installable voice diary that turns spoken moments into editable memories with a transcript, title, summary, mood, emotional tags, and optional place. The production URL is configured as [memoravoiceai.vercel.app](https://memoravoiceai.vercel.app).

## What is included

- Browser-native microphone recording, live speech recognition, partial transcripts, confidence feedback, waveform visualization, language selection, and resilient typed fallback
- Gemini transcript refinement, titles, emotional summaries, moods, tags, and individual memory reflections
- MongoDB-backed, owner-scoped memory CRUD with Zod validation and idempotent offline retries
- Better Auth email/password sign-in; Google OAuth and Resend-backed email sign-in links are optional and their UI only appears when the server has the matching credentials configured
- Searchable list and real calendar views, memory editing/deletion, private speech-synthesis narration, JSON/Markdown export, and structured location labels
- A server-rendered public landing page (how it works, features, privacy, FAQ) and a `/privacy` data-handling page, plus the app dashboard, bottom navigation, desktop sidebar, and lightweight original editorial illustrations
- Persisted light/dark/system theming and voice preferences through Zustand
- Serwist PWA installation with a Home Screen prompt, offline draft queues, a cached public demo, and user-scoped IndexedDB reading copies of previously loaded private memories
- Web Push reminders at 10:30 PM in the writer's own time zone, sent only on days their page is still empty
- Per-page metadata with canonical URLs, a build-time generated Open Graph/Twitter card, JSON-LD (`Organization`, `WebSite`, `WebApplication`, `FAQPage`, `BreadcrumbList`), `robots.txt`, and `sitemap.xml`
- Vitest, React Testing Library, API tests, and mobile/desktop Playwright flows

## Stack

- Next.js 16.3.0 App Router with React 19.2.8 and strict TypeScript 5.9
- Tailwind CSS 4.3 using CSS-first configuration, plus shadcn-style UI primitives
- Zustand 5 and Motion 12 for persisted preferences and focused interface transitions
- MongoDB 7, Mongoose 9, Better Auth 1.6, Zod 4, and `@google/generative-ai`
- Serwist 9.5 for the service worker and runtime caching

Node.js 20.9 or newer is required.

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The public interactive sample is at `/demo`; `/app` requires a configured account and session.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas or local connection string used by memories and Better Auth |
| `MONGODB_DB_NAME` | Database name; defaults to `memoravoice` |
| `GEMINI_API_KEY` | Gemini API key from Google AI Studio |
| `GEMINI_MODEL` | Optional model override; defaults to `gemini-2.5-flash` |
| `BETTER_AUTH_URL` | Public application origin, without a trailing path |
| `BETTER_AUTH_SECRET` | Random secret containing at least 32 characters |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional Google OAuth credentials; the "Continue with Google" button is rendered only when both are set |
| `RESEND_API_KEY` / `AUTH_EMAIL_FROM` | Optional email sign-in links; the magic-link option and `/magic-link` route are enabled only when both are set |
| `MEMORAVOICE_DEMO_DATA` | Serves curated read-only examples if MongoDB is absent |
| `MEMORAVOICE_DEMO_MODE` | Development-only auth bypass; ignored in production builds |
| `AI_RATE_LIMIT_MAX` / `AI_RATE_LIMIT_WINDOW_MS` | Per-instance fallback limits for Gemini endpoints |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Web Push identity; the reminder UI stays hidden until both are set. Generate with `npx web-push generate-vapid-keys` |
| `VAPID_SUBJECT` | `mailto:` address Push services can contact |
| `CRON_SECRET` | Shared secret the reminder cron sends as `Authorization: Bearer <secret>` |

Generate a Better Auth secret with:

```bash
openssl rand -base64 32
```

For local development, set `BETTER_AUTH_URL=http://localhost:3000`. For the target deployment, use:

```dotenv
BETTER_AUTH_URL=https://memoravoiceai.vercel.app
```

Create a MongoDB Atlas database, allow the deployment environment to connect, create a least-privilege database user, and place its URI in `MONGODB_URI`. Do not commit `.env.local`.

For Google OAuth, configure these authorized origins and callbacks:

```text
http://localhost:3000
http://localhost:3000/api/auth/callback/google
https://memoravoiceai.vercel.app
https://memoravoiceai.vercel.app/api/auth/callback/google
```

Magic links require a verified Resend sender matching `AUTH_EMAIL_FROM`. Email/password authentication works without Google or Resend, and the sign-in screens automatically hide any provider that is not configured on the server.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start local Turbopack development |
| `npm run build` | Build the optimized app and service worker |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript |
| `npm run test` | Run unit, component, and API tests |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:coverage` | Generate V8 test coverage |
| `npm run test:e2e` | Run Playwright in system Chrome on mobile and desktop profiles |
| `npm run check` | Run lint, TypeScript, and Vitest together |

## Project structure

```text
src/
├── app/
│   ├── api/                 auth, AI, location, and memory route handlers
│   ├── app/                 protected journal routes
│   ├── demo/                public interactive sample
│   ├── offline-memories/    user-scoped offline reading library
│   ├── privacy/             public data-handling page
│   ├── serwist/             generated service-worker route
│   ├── opengraph-image.tsx  build-time social card (reused by twitter-image.tsx)
│   └── ~offline/            navigation fallback
├── components/
│   ├── pwa/                 install and network behavior
│   ├── seo/                 structured data
│   ├── illustrations/       shared responsive editorial artwork
│   └── ui/                  shadcn-style primitives
├── domain/                  memory contracts and validation
├── features/
│   ├── auth/
│   ├── dashboard/
│   ├── landing/             server-rendered public pages and their copy (content.ts, privacy-content.ts)
│   ├── memories/
│   ├── settings/
│   └── voice/
├── lib/                     auth, database, Gemini, PWA, and API utilities
└── models/                  Mongoose models
```

Tailwind 4 tokens, responsive rules, safe-area handling, dark mode, focus treatment, and reduced-motion fallbacks live in `src/app/globals.css`. No legacy `tailwind.config.ts` is required.

## PWA and offline behavior

The service worker is disabled in development to avoid stale assets during Fast Refresh. Test the real PWA with:

```bash
npm run build
npm run start
```

Then open Chrome DevTools → Application to inspect the manifest, icons, service worker, and caches. Visit the app online once before testing offline.

Mobile microphone permission and service-worker installation require a trustworthy origin. A phone opening `http://<lan-ip>:3000` cannot request microphone access and only creates a home-screen shortcut. Use a deployed HTTPS URL or, for an Android device connected over USB, expose a production build as secure loopback:

```bash
npm run build
npm run start
adb reverse tcp:3000 tcp:3000
```

Open `http://localhost:3000` in Chrome on the phone and install from that origin. If microphone permission was previously denied, allow it in the phone's app/site settings before trying again; browsers cannot display the native prompt again while permission remains blocked.

The built app shell (`/_next/static`), `/`, `/demo`, `/offline-memories`, and the fallback page are precached; files under `public/` are served normally and cached at runtime on first use. Private `/app` documents and `/api` responses are deliberately network-only so Cache Storage cannot leak one account’s responses into another session. The client stores a separate IndexedDB reading snapshot under the authenticated user ID, clears the active pointer on sign-out, and offers explicit controls to remove cached memories and queued drafts. Offline writes use an account-scoped queue and stable request IDs, preserving the original recording time and preventing duplicate records on retry.

## Voice and location notes

Microphone audio stays in the browser for review and replay before save. Persisted memories currently use `SpeechSynthesis` narration; raw recording blobs are not uploaded or permanently stored. Add authenticated object storage and signed URLs before advertising permanent original-audio playback.

Reverse geocoding uses the public OpenStreetMap Nominatim service with attribution, a descriptive user agent, request timeouts, and conservative per-instance limits. For sustained production traffic, use a hosted geocoding provider or a policy-compliant dedicated Nominatim instance.

The in-memory AI and location rate limiter protects a single runtime instance. A production serverless deployment should also configure Vercel Firewall rate limits or a shared datastore limiter.

## Deployment

1. Import the repository into Vercel.
2. Add all production environment variables, with `BETTER_AUTH_URL=https://memoravoiceai.vercel.app` and `MEMORAVOICE_DEMO_MODE=false`.
3. Add the production Google callback URL before enabling Google sign-in; without `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` the Google button is not shown.
4. Deploy and verify `/`, `/privacy`, `/sign-in`, `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml`, and `/opengraph-image`.
5. Run a real sign-up, memory save, refresh, offline reading, and sign-out/cache-clear check against the deployed origin.

## Nightly reminders

`vercel.json` schedules `GET /api/cron/reminders` at `0 17 * * *` (17:00 UTC = 22:30 IST). The endpoint:

1. rejects any request without `Authorization: Bearer $CRON_SECRET`;
2. reads every push subscription and works out the local clock time in each writer's own IANA zone;
3. skips anyone outside a 45-minute window around their chosen reminder time;
4. skips anyone who already has a page for their local today;
5. sends one push, records the local date, and deletes subscriptions the browser has dropped (404/410).

Because the schedule is a single daily UTC time, one cron covers one time zone. Move it to hourly (`0 * * * *`) on a plan that allows it and every zone is covered, since the per-writer filtering already happens inside the endpoint.

Test it locally with:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/reminders
```

## Merging pre-diary entries

Memories saved before the diary rewrite have no `diaryDate` and show as separate cards for the same day. Fold them into one page per local day:

```bash
node scripts/merge-legacy-diary-days.mjs --dry-run
node scripts/merge-legacy-diary-days.mjs --timezone=Asia/Kolkata
```

## Sitemap and Google Search Console

The app generates:

```text
https://memoravoiceai.vercel.app/robots.txt
https://memoravoiceai.vercel.app/sitemap.xml
```

After deployment:

1. Add and verify the `memoravoiceai.vercel.app` URL-prefix property in Google Search Console.
2. Open **Sitemaps**, submit `sitemap.xml`, and confirm it can be fetched.
3. Use **URL inspection** on `/` and `/privacy` and request indexing.
4. Keep private app, API, auth, demo, and offline routes marked `noindex`; only genuinely public pages belong in the sitemap.
5. Validate the structured data on `/` with the Rich Results Test (FAQ and software application) after each content change.

## Assets and attribution

- `public/images/voice-journal-hero.jpg` and `journal-keepsakes.jpg` are original generated editorial illustrations created and web-optimized for this project.
- Place labels are © OpenStreetMap contributors.
