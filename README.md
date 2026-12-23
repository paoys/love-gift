# Love Gift

A small web app for making a private, password-protected gift page for someone you love — an anniversary letter, a birthday countdown, a playlist with a note — and sending it as a single link or QR code.

There are two halves:

- **The gift** — an editorial, romantic, full-screen story that opens with a passcode and unfolds through a hero cover, a letter, songs, a live countdown and a finale.
- **The studio** — a warm, light workspace where you design, write, arrange, preview and publish a gift from your phone or laptop.

The demo gift lives at **`/`** (redirects to `/g/demo-7Kq2xP9mVa`). Its passcode is **`1402`**.

---

## Features

### The gift viewer

- **Themed lock screen** — numeric keypad (and physical keyboard on desktop), passcode length 4–6, optional hint, auto-opens for gifts with no passcode, inline errors for wrong code, rate limit, network failure or a gift that is gone.
- **Petal-bloom transition** into the gift after unlocking.
- **Hero cover** in three layouts: *Polaroids* (photo wall around the headline), *Poster* (big centred statement with a photo strip), *Split* (headline beside a photo collage).
- **Letter** that types itself out paragraph by paragraph, with a **Show all** skip control; layouts *Paper* (handwritten keepsake card) and *Open* (serif letter on open space).
- **Songs** — play 30-second previews of Spotify tracks (artwork, title, artist) in *Grid* or *List* layout, with loading, error and empty states.
- **Countdown** — live days / hours / minutes / seconds to a date you choose, with a custom message for when the moment arrives.
- **Finale** — closing line in *Hearts* or *Glow* layout.
- **Ambient effects** — none, petals, hearts or drifting stars.
- **Motion & accessibility** — respects `prefers-reduced-motion`, scroll progress bar, a "restart" pill to go back to the lock screen, semantic headings and focus-visible styles.
- **Embeddable** at `/embed/<slug>`, served with a `frame-ancestors *` CSP so it can live inside another page in an `<iframe>`.

### The studio

- **Email + password and Google sign-in** (Supabase Auth) with no email sending needed for day-to-day use, show/hide password, account creation, and an **in-app browser tip** (Instagram / Facebook / WhatsApp / TikTok webviews block Google sign-in, so it points people to email + password or a real browser).
- **Four steps** in a left icon rail, with a **live phone preview** beside the editor (a slide-over drawer on tablets, a toggleable overlay on mobile):
  1. **Design** — 8 colour themes (Wine, Midnight, Forest, Blush, Sunset, Ocean, Lavender, Noir) plus custom colours, 4 font pairings (Romantic, Editorial, Modern, Minimal), ambient effect, and a **live WCAG contrast check** with a one-click fix for unreadable palettes.
  2. **Lock** — passcode (4–6 digits, or none), hint, and starter content.
  3. **Story** — add, remove, reorder (drag or arrows) and edit sections: hero, letter, songs, countdown, finale. Each section has its own layout options. Photos can be uploaded with **crop & zoom** (re-encoded as WebP/JPEG, longest edge 1200 px), captioned, **reordered** and removed; up to 6 per hero.
  4. **Publish** — set or keep a passcode, optional expiry date, publish/unpublish, **QR code** (PNG & SVG download), copy link, native share where available, **embed snippet**, and **delete gift** (typed `DELETE` confirmation; removes storage photos too).
- **5 ready-made templates** — Anniversary, Birthday, Long distance, Just because, Thank you — plus a blank start. Templates keep your existing lock/passcode and ask before replacing a non-blank gift.
- **Autosave** (900 ms debounce) with Saved / Saving / Error + Retry states, signed photo URLs refreshed on load, and a warning before leaving with unsaved changes.
- Optional **installable PWA** with generated icons and an offline fallback page.
- **Frame-time HUD**: add `?perf=1` to any page to see live fps, p95 frame time, longest frame and count of long frames (>25 ms).

---

## Tech stack

- [Next.js 15](https://nextjs.org) (App Router) + React 19 + TypeScript (strict)
- Tailwind CSS v4 (utility layer) plus a hand-written design system in `app/globals.css` for the gift and `app/studio/*.css` for the studio
- [Supabase](https://supabase.com) — Postgres, Row Level Security, Storage, Auth (email + password, Google OAuth)
- Zod for the gift config schema; `next/font` for the seven typefaces; `qrcode` for the QR code; `lucide-react` for icons
- `react-easy-crop` for photo cropping; `@dnd-kit` for drag-and-drop section and photo ordering
- Tests: Node's test runner via `tsx` (unit + PGlite-backed rate-limit/RLS tests) and Playwright (cross-browser E2E)

---

## Quick start

```bash
npm install
npm test          # unit + database-logic tests, no network needed
npm run dev       # http://localhost:3000  →  demo gift at /  (code 1402)
```

You need Supabase only for the studio (`/studio`) and for real gift links. The demo gift at `/` is fully self-contained.

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL editor. This creates the `gifts` and `attempts` tables with RLS, the `claim()` rate-limit function, and a private `photos` storage bucket (2 MB per file, `image/webp` and `image/jpeg`).
2. Copy `.env.example` (or create `.env.local`) with:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon / publishable key>
   SUPABASE_SERVICE_ROLE_KEY=<service role key — server only, never expose it or prefix it with NEXT_PUBLIC_>
   ```

3. In **Supabase → Authentication → URL Configuration**, set your **Site URL** and add `<your site>/studio` (e.g. `http://localhost:3000/studio`) to the redirect URLs — Google sign-in and any confirmation links return there.
4. In **Supabase → Authentication → Providers**:
   - **Email:** enabled. Turn **Confirm email** off so new accounts can sign in right away without sending any mail (the studio enforces passwords of at least 8 characters).
   - **Google (optional but shown in the UI):** In [Google Cloud Console](https://console.cloud.google.com/apis/credentials) create an **OAuth client ID** of type *Web application*. Add your origins (`http://localhost:3000`, `https://<your-domain>`) as **Authorized JavaScript origins** and `https://<project-ref>.supabase.co/auth/v1/callback` as an **Authorized redirect URI**. Paste the Client ID and Client Secret into Supabase → Authentication → Providers → Google and enable it.
5. `npm run dev`, open `/studio`, create an account with email + password (or continue with Google) and build a gift.

No database migration is needed if you already ran an earlier `schema.sql`: the gift config is validated in application code and stays backward compatible (old version-1 gifts are accepted and receive defaults for new fields).

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js dev server. |
| `npm run build` | Production build (also fetches the Google fonts at build time, so the build machine needs network access to `fonts.googleapis.com` / `fonts.gstatic.com`). |
| `npm run start` | Serve the production build. |
| `npm test` | Unit tests (`tests/*.test.ts`): schema, templates, contrast, editor helpers, frame stats, user-agent detection, auth validation and error messages, datetime, photo sizing, Spotify link parsing, and PGlite tests for the rate-limit function and RLS. |
| `npm run test:e2e` | Playwright end-to-end tests across Chromium, Firefox, WebKit, Pixel 7 and iPhone 14. Builds and starts a production server on port 3100 with dummy Supabase env vars, so it never touches your real project. |

For Playwright the first time, install browsers:

```bash
npx playwright install chromium firefox webkit
```

---

## Project structure

```text
app/
  page.tsx                 redirects to the demo gift
  g/[slug]/page.tsx        public gift page (lock + appearance only in the HTML)
  embed/[slug]/page.tsx    embeddable variant (CSP frame-ancestors *)
  studio/                  studio route, layout & stylesheets
  api/unlock/route.ts      POST: checks the passcode (rate limited), returns the gift
  api/publish/route.ts     POST: saves / publishes / unpublishes a gift (authenticated)
  api/spotify/route.ts     resolves Spotify share links to a track id
  manifest.ts              PWA manifest
  icon.tsx, apple-icon.tsx, icons/[size]/route.tsx   generated PNG icons
  offline/page.tsx         offline fallback
  not-found.tsx            friendly 404
components/
  Gift.tsx, LockScreen.tsx, Bloom.tsx, Ambient.tsx, sections.tsx   the gift viewer
  PerfHud.tsx, PwaRegister.tsx
  studio/                  Studio, AuthScreen, Editor, PhonePreview, panels/, SectionEditors,
                           PhotoManager, CropDialog, TemplatePicker, ui.tsx
lib/
  config.ts                Zod schema, types and shared helpers
  appearance.ts            theme presets, font pairings, effects, layout options
  contrast.ts              WCAG contrast maths, palette audit and auto-fix
  sections.ts, templates.ts, editor.ts   section metadata/factories, templates, immutable edit helpers
  photo.ts, datetime.ts, ua.ts, perf.ts, auth.ts   cropping/output sizing, local datetime I/O, in-app browser detection, frame stats, sign-in validation/errors
  gift-page.ts, studio-data.ts, server.ts, supabase.ts, spotify.ts, sample.ts
public/sw.js               service worker
supabase/schema.sql        database, RLS, rate limit and storage bucket
tests/                     Node unit tests (+ PGlite database tests)
e2e/                       Playwright specs
```

---

## How it works

### Data & security

- The public gift page and `/embed/<slug>` only receive the **lock settings and appearance** (theme, fonts, effect) from the server. The actual contents of the gift are returned by `POST /api/unlock` after the passcode is verified, so they are not present in the page source before unlocking.
- Passcodes are stored as salted scrypt hashes. Wrong attempts are throttled with the `claim()` Postgres function (per slug + IP, and per slug globally) with exponential back-off.
- `gifts` and `photos` are protected by Row Level Security: owners can only read/write their own rows and files. Only `/api/publish` uses the service-role key, on the server. Signed photo URLs are short-lived and refreshed when the studio loads a gift.
- Saved config strips temporary signed URLs and keeps only storage paths and captions.

### Gift config

`lib/config.ts` defines the schema (`GiftConfig`). Existing version-1 configs (with only `version`, `theme`, `lock`, `restart` and the four original section types) still parse: new fields have defaults — `fonts: "romantic"`, `effect: "none"`, `layout` per section. Limits include hex colours, passcode length 0 or 4–6, a maximum of 20 letter paragraphs, 12 photos (the studio caps new uploads at 6), and a valid ISO date for countdown targets.

### Studio sign-in

- The sign-in screen (`components/studio/AuthScreen.tsx`) offers **email + password** (sign in or create an account, with a show/hide password toggle) and **Continue with Google**.
- Returning users call `signInWithPassword`; new accounts call `signUp`. With **Confirm email** turned off in Supabase, sign-up signs the person in immediately — no magic links, no email rate limit. If Confirm email is on, a "check your inbox" notice is shown instead.
- Google uses `signInWithOAuth({ provider: "google", redirectTo: location.origin + "/studio" })`; Supabase handles the round-trip and the studio's `onAuthStateChange` listener picks up the session.
- Validation and friendly error mapping (wrong credentials, weak password, existing account, disabled sign-ups, Google provider not enabled) live in `lib/auth.ts` and are unit-tested. In-app browsers still show a tip because Google blocks OAuth inside social webviews; email + password works there.
- No SMTP setup is required for this flow. Forgot-password / password-reset emails are not wired up yet.

### Studio behaviour

- Every edit goes through an immutable `update(mutate)` helper; autosave serialises the config (stripping temporary signed URLs) and writes it to the `gifts` row under the signed-in user's own session and RLS. Publishing, passcode changes, expiry and unpublishing go through `/api/publish`.
- New blank gifts open the template picker automatically. Choosing a template keeps your current passcode/lock settings and asks before replacing content.
- Publishing with an existing passcode lets you leave the passcode field empty to keep it, or explicitly remove it. If you publish with no passcode and no existing one, the gift opens straight away.
- Photo uploads are checked in the browser (type, 30 MB pre-check), then cropped in a modal and re-encoded to WebP (JPEG fallback) with a longest edge of 1200 px. The bucket itself enforces a 2 MB limit per file; if an encoded file is still too large the upload shows an error toast.

### Customising

- **Add a section type**: add a schema to `lib/config.ts`, metadata + a factory in `lib/sections.ts`, a viewer component in `components/sections.tsx` and register it in `registry` (and add it to the editor switch in `components/studio/SectionEditors.tsx`).
- **Add a theme**: append a preset to `THEME_PRESETS` in `lib/appearance.ts`; contrast is checked automatically in the studio.
- **Change colours or type**: the viewer design tokens live at the top of `app/globals.css`; font pairings are mapped with `[data-fonts="…"]` rules there, and the families are loaded in `app/layout.tsx`.
- **Embedding**: publish a gift, then copy the iframe snippet from the Publish step. Height is up to you; the gift scrolls inside the frame.

### PWA & offline

- `app/manifest.ts` and the generated `LG` monogram icons make the studio installable. The service worker only registers in **production** builds.
- `public/sw.js` precaches the `/offline` page, manifest and icons, never caches `/api`, `/studio`, `/g/` or `/embed/` responses, and shows the offline page when a navigation fails. Gifts and the studio still need a connection; offline support is a graceful fallback, not offline editing.

### Performance measurement

- Open any page with `?perf=1` (e.g. `/g/demo-7Kq2xP9mVa?perf=1` or `/studio?perf=1`) to show the frame-time HUD. It reports rolling fps, p95 frame time, max frame time and the number of long frames (>25 ms) over roughly a third of a second, which is useful on a real phone while the bloom, ambient effects and letter typing are running.
- `lib/perf.ts` holds the pure summary function and is unit-tested.

### Testing

- `npm test` runs 17 Node tests, including the original Spotify-link parser, sign-in validation/error messages, and PGlite-backed checks of the rate-limit function and RLS policies.
- `npm run test:e2e` runs Playwright on five projects: desktop Chromium, Firefox and WebKit, plus Pixel 7 and iPhone 14 emulation. Specs cover the lock screen, wrong-code error and unlock, keyboard entry, the letter typing and **Show all**, horizontal-overflow checks in every section, the embed route and its CSP header, PWA manifest/icons/service worker, the offline page, the 404 page, the `?perf=1` HUD, studio sign-in form validation (email/password, account-creation switch, password visibility toggle, Google button) and the in-app browser tip.
- **Not covered by E2E**: the signed-in studio editors, autosave, publish/delete and photo upload, because those mutate a real Supabase project and the test suite intentionally uses dummy env vars against an unreachable local address. Those flows are covered on the component/logic side by unit tests and should be smoke-tested against a staging project before big changes.

---

## Deploying

1. Import the repository into Vercel (or any Node host that supports Next.js 15) and set the same three environment variables from `.env.local`. `NEXT_PUBLIC_*` values are inlined at build time, so set them before building. Store `SUPABASE_SERVICE_ROLE_KEY` as a Secret/Sensitive variable.
2. In Supabase → Authentication → URL Configuration, set the **Site URL** to `https://<your-domain>` and add `https://<your-domain>/studio` as a redirect URL.
3. In Supabase → Authentication → Providers, keep **Email** enabled and **Confirm email** off. For the Google button, register `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI in Google Cloud and add `https://<your-domain>` as an authorized JavaScript origin, then enable the Google provider with that Client ID/Secret.
4. Build with `npm run build`, serve with `npm run start`.

Free tiers on Supabase and Vercel have limits on storage, bandwidth, emails, database size and inactive projects — check their current pricing pages. This auth setup sends no emails unless you turn Confirm email on or add password resets, which need custom SMTP. The photo bucket is limited to 2 MB per file and gifts to 6 photos per hero in the studio.

---

## What was on the "Not built yet" list

All of it is now built:

| Item | Where |
| --- | --- |
| Other themes | 8 presets + custom colours, live contrast audit with one-click fix (`lib/appearance.ts`, `lib/contrast.ts`, `DesignPanel`) |
| Ambient effects | none / petals / hearts / stars (`components/Ambient.tsx`) |
| Countdown section | live countdown with done message (`components/sections.tsx`, `SectionEditors`) |
| Section add / remove / reorder | drag-and-drop + move buttons, minimum one section (`StoryPanel`, `lib/editor.ts`) |
| Templates | 5 templates + blank, confirm before replacing, keeps lock (`lib/templates.ts`, `TemplatePicker`) |
| Extra layouts | hero Polaroids/Poster/Split, letter Paper/Open, songs Grid/List, finale Hearts/Glow |
| Crop | crop & zoom dialog, WebP/JPEG output ≤1200 px (`CropDialog`, `lib/photo.ts`) |
| Photo reorder | drag-and-drop, arrow buttons and captions (`PhotoManager`) |
| Font pairings | Romantic, Editorial, Modern, Minimal via `next/font` + CSS variables |
| Contrast warning | WCAG checks for body, accent and inverse text, with auto-fix (`lib/contrast.ts`, `DesignPanel`) |
| Delete gift | typed confirmation, removes storage photos and the row, then resets the studio (`PublishPanel`) |
| QR enhancement | styled QR with PNG and SVG download (`PublishPanel`) |
| Embed | `/embed/<slug>` with CSP and copyable iframe snippet |
| PWA / offline | manifest, generated icons, service worker, offline page, production-only registration |
| In-app browser tip | shown on the studio sign-in screen inside social webviews: explains that Google sign-in is blocked there while email + password works (`lib/ua.ts`, `AuthScreen`) |
| Frame-time measurement | `?perf=1` HUD backed by `lib/perf.ts` |
| Cross-browser tests | Playwright on Chromium, Firefox, WebKit, Pixel 7 and iPhone 14 (`e2e/`) |

### Ideas that could come next

- A "Forgot password?" flow (needs custom SMTP or a transactional email provider).
- Authenticated studio E2E against a disposable Supabase branch or local Supabase stack.
- Offline viewing of already-unlocked gifts (the service worker deliberately does not cache gift responses today).
- Real Spotify playback via OAuth (today only 30-second previews are used, with no login needed).
- Image compression server-side or a larger bucket limit for very detailed photos.
- Multiple gifts per account with a dashboard (today the studio edits one gift at a time and creates a new one when signed in without an existing gift).
