# Warmmap Cards

A focused digital business card app built with Next.js App Router, TypeScript, Google OAuth (Auth.js), and MongoDB. Create a profile, choose a theme, publish a public card, and share a QR code. Contacts are saved inside each person’s WarmMap Cards account, with event context and private notes. All features, including event creation and sharing, are free.

The interface follows the WarmMap Dine / Sales family: a rounded W mark, Geist typography, stone surfaces, and orange actions. Tailwind CSS v4 runs through PostCSS. `src/app/globals.css` defines the shared theme, `warmmap-theme.css` applies the product styles with Tailwind, and `legacy.css` retains the existing responsive card and form geometry in the components layer. `src/components/brand.tsx` provides the reusable Tailwind wordmark and mark for the dashboard, sign-in, and public cards. Geist is bundled locally through the `geist` package.

Use **Scan QR** in the top bar to scan with your camera or upload a PNG, JPG, or WebP QR image. Scanning happens on-device using [jsQR](https://github.com/cozmo/jsQR). Camera access requires HTTPS or localhost and starts only after pressing **Start camera**. It stops when a code is detected or the scanner closes. Signed-in contact scans save automatically under the active event or **Unknown** when none is selected. Add private notes afterward. Ordinary website QRs require review before saving. Without sign-in, **Save on this device** uses a separate demo store.

**Share & QR** lets you publish your card, choose a custom public address, or enable a revocable unlisted link. Signed-in cards download an 800px PNG for the active share link. Old snapshot QRs and local demo QRs still open through `/collect`. Each QR preset has its own link and saved field selection. Edit its labels, theme, or field selection in place, choose whether to refresh its details from your current card, and disable or restore its link.

**My contacts** supports searching names, companies, events, and notes, and filtering by event. Open a contact for meeting history and editable notes/date/event. Re-scanning a matching email or the same Warmmap profile adds a meeting to the existing person. **Events** groups contacts and conversations by occasion. Public cards also offer **Save to Warmmap contacts**, so scanning with the phone’s own camera can lead into the same flow. Contact downloads to a phone have been removed; the legacy download endpoint returns HTTP 410. A warm introduction draft uses your latest meeting notes and can be edited and copied. Nothing is sent automatically.

## Scanning at an event

Create an event in **Events**, then press **Join event**. An event-mode banner shows which event is active. WarmMap Cards QR links and imported contact vCards scanned inside the app are saved automatically to that event, with today’s meeting date. Add private notes on the scan result afterward. Ordinary website QRs still require review and manual saving. Public-card pages preselect the active event but keep manual saving, so simply opening a page never adds a contact.

The active event persists per account in MongoDB (or in local storage for the demo), including across reloads and navigation. Use **Switch event** or **Leave event** in the banner when moving on. Each scan keeps the event it started with; switching does not move old meetings. Saving retries use a scan UUID to avoid duplicate meetings. This is a private attendance context for your contacts; joining does not publish an attendee list or share notes with other people.

You can try this flow at `/demo` while remaining signed in. Demo events and contacts stay in local storage and do not modify your account.

## Share an event with other attendees

On an account event, choose **Share event** to create its stable invitation link and downloadable event QR. Only the organizer can create the invitation. Anyone with that link can preview the event name, date, and location; organizer notes, contacts, and attendee information are excluded. The event QR works both in the in-app scanner and with a phone’s ordinary camera.

Invitees sign in with Google and return to the same invitation, then press **Join event & start scanning**. Joining creates an idempotent membership to the same event ID and activates it in that attendee’s account. Contacts scanned there are stored with the shared event ID but owned by the scanning account. Event counts show each person’s own saved contacts and meetings. Organizers cannot read attendees’ contacts or meeting notes, and attendees cannot read organizer notes or other attendees’ contacts. Leaving event mode sends subsequent scans to Unknown without removing the event’s history.

Use an accessible HTTPS deployment and set `AUTH_URL` to that deployment before distributing invitations to other people. A `127.0.0.1` or `localhost` link only opens the app on the same computer. Existing private events remain private until their organizer creates a share link. Demo events cannot create real invitations.

## Run locally

Requires Node.js 20.9+ and a MongoDB replica set or Atlas deployment. Contact merges and workspace lifecycle operations use transactions.

```powershell
npm install
# Only if .env.local does not already exist:
Copy-Item .env.example .env.local
npm run dev
```

Open http://127.0.0.1:3000. Without credentials, the app offers a **local demo**: edits persist in browser storage, and its QR opens a contact snapshot inside WarmMap Cards. Demo data is not published or stored in MongoDB. Signing in starts your own profile rather than publishing the sample data.

## Enable Google sign-in and persistence

1. In Google Cloud Console, configure the OAuth consent screen, then create an OAuth client of type **Web application**. For external testing, add your Google account as a test user.
2. Add `http://127.0.0.1:3000` as an authorized JavaScript origin and `http://127.0.0.1:3000/api/auth/callback/google` as an authorized redirect URI. Add your HTTPS deployment origin and equivalent callback for production.
3. Put the client ID and secret into `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` in `.env.local`.
4. Generate `AUTH_SECRET` with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` and add the value to `.env.local`.
5. Set `MONGODB_URI` to your MongoDB connection string and `MONGODB_DB` to the database name. For Atlas, configure a database user and allow network access from your deployment. Never expose these variables with a `NEXT_PUBLIC_` prefix.
6. Set `AUTH_URL` to your public origin (local default: `http://127.0.0.1:3000`). Restart the server.
7. Sign in, edit your profile, check **Publish my card**, then save. Share or download the QR from **Share & QR**.

The `/signin` page shows which server settings are missing, without displaying secrets. Google sign-in requires only the Google credentials and `AUTH_SECRET`; MongoDB configuration is checked separately for persistence. `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` aliases are accepted too. The app routes sign-in through the `AUTH_URL` origin to keep OAuth cookies and the callback on the same host. Use `http://127.0.0.1:3000` consistently for local Google sign-in. Keep your session secret stable after setup; rotating it signs everyone out.

The OAuth route uses Auth.js core with a standard Web Request to preserve the exact registered host. Next.js `NextURL` normalizes loopback IPs to `localhost`; avoiding that normalization prevents mismatched callback URLs and cookies. CSRF, PKCE, and normal Auth.js session validation remain enabled.

Phones must be able to access the URL encoded in a published QR. A localhost URL only works on the same computer. Use an HTTPS deployment for real sharing, and scan the deployed QR with a phone to verify the complete flow.

## Project layout

```text
src/
  app/                  # Next.js frontend and backend
    api/auth/           # Google OAuth endpoints
    api/profile/        # Authenticated profile GET / PUT
    api/network/        # Private contacts, events, meetings, and safe QR resolution
    collect/            # Browser-decoded shared contact snapshots
    p/[slug]/           # Public profile page
  components/           # Dashboard, editor, QR tools, reusable contact card
  lib/                  # MongoDB connection, validation, vCard serialization
  models/               # Public profile queries
  auth.ts               # Google OAuth and JWT session configuration
```

## Data and privacy

The public homepage includes search and social metadata. Set `SITE_URL` to the canonical HTTPS origin if it differs from `AUTH_URL`. Local HTTP and Vercel preview builds use `noindex`. On the public site, the sitemap lists the homepage and published cards whose owners enable **Allow search engines to index my public card**. Private workspaces, invite links, and other shared cards use `noindex` and stay out of the sitemap.

Each Google account signs in to one workspace. Account settings can transfer an entire workspace to an empty workspace's verified Google address, using a single-use code that expires after 30 minutes. The original sign-in loses access when the recipient accepts. Workspace deletion requires a typed confirmation. Google tokens are not stored in profile documents. Anyone with a published, unlisted, or enabled preset link can read the details shared through that link.

Unpublish to disable the public profile link and revoke any active unlisted link separately. Preset links have their own disable control. These controls cannot revoke legacy snapshots encoded directly in a QR or contacts that somebody already saved in their account.

Saved contacts, events, and meeting notes are separate from public profiles. Every contact read and write is scoped to the signed-in account, and event references require ownership or membership. Each new meeting stores a snapshot of the event name, date, and location; unassigned meetings explicitly store Unknown. Organizer notes are excluded from these snapshots. Scanned websites are never fetched by the server: only public Warmmap profiles on the current app origin are resolved. A saved contact is a snapshot and remains in the saving account after the original card is unpublished. Demo contacts stay on the current browser origin and are not automatically copied to a Google account. When signing in from a scanned card, the pending QR is kept in session storage on that origin so it can be reviewed after sign-in.

MongoDB collections are `warmmap_card_profiles`, `warmmap_card_contacts`, and `warmmap_card_events`. They intentionally do not share collections or indexes with the larger Warmmap Network app, even when both use the same MongoDB database.

## Validation

```powershell
npm run typecheck
npm test
npm run build
```

Tests cover contact validation, URL protocol restrictions, vCard injection escaping, and UTF-8 line folding. Live Google sign-in and MongoDB persistence require your own credentials and should be checked after configuration.

With the local app running and MongoDB configured, `npm run test:integration` checks real authenticated API writes using short-lived sessions for two unique test accounts. It verifies the exact OAuth callback URL, cross-account isolation, event ownership, repeat-scan deduplication, meeting edits, public QR resolution, private-note exclusion, and unpublishing. It cleans up only records for those test accounts and refuses to run against a remote app.

Reference: [Next.js route handlers](https://nextjs.org/docs/app/getting-started/route-handlers) and [Auth.js Google setup](https://authjs.dev/getting-started/providers/google).
