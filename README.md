# SYP3 Client Data

Private full-stack workspace for organizing SYP3 web-design prospect research, extracting structured client records from scattered Markdown, and tracking outreach status.

## Business context

SYP3 is a planned web design business focused mainly on small businesses in India. Prospect research commonly covers interior and kitchen design, home builders, wedding venues, clinics, photographers, restaurants, and other local businesses supplied by the team.

Research files may contain business category, business name, address, Google Maps link, third-party listings, phone numbers and emails, social profiles with follower and activity evidence, listing signals, a dedicated website, and a reason to approach the business. Source files can be scattered; missing information must remain blank rather than being invented.

## What is implemented

- Password-protected single-user workspace using `WEBSITE_PASSWORD`.
- Mobile-first navbar and sidebar. The navbar filters clients by `call`, `success`, `working`, `pending`, and `fail`.
- Sidebar folders such as city or batch folders. `+ Create` adds a folder, and selecting it loads that folder in the main area.
- Markdown paste area with `Extract clients`. Extraction uses OpenAI model `gpt-6-luna`, shows progress text and a progress bar, then saves records to MongoDB.
- Client cards show the structured fields, external links, status actions, `Client note`, and `My note`.
- New records start in `call`. Status buttons move a card between navbar menus. Notes save independently.
- Duplicate protection uses a normalized business-name key: lowercase, Unicode-normalized, punctuation removed, and whitespace collapsed. It is unique per folder.

## Routes and important files

- `/` — login or workspace
- `/api/auth` — create or clear the httpOnly session cookie
- `/api/folders` — list and create folders
- `/api/clients` — list clients for a folder and status
- `/api/clients/[id]` — update status or notes
- `/api/extract` — extract and save clients
- `src/components/Navbar.tsx`, `Sidebar.tsx`, `Workspace.tsx`, `ClientCard.tsx`
- `src/lib/mongodb.ts`, `repositories.ts`, `openai.ts`, `auth.ts`

## MongoDB schema

Database: `clientdatasyp3`

### `folders`

- `_id`: ObjectId
- `name`: string, display name
- `normalizedName`: string, unique
- `createdAt`, `updatedAt`: Date

### `clients`

- `_id`: ObjectId
- `folderId`: ObjectId reference to `folders`
- `businessName`: string
- `normalizedName`: string; unique together with `folderId`
- `category`, `address`, `googleMapsUrl`, `website`: string
- `listings`: `{ name, url, details }[]`
- `phones`, `emails`, `listingSignals`: string arrays
- `socialProfiles`: `{ platform, url, followers, activity }[]`
- `whyApproach`, `clientNote`, `myNote`: string
- `status`: `call | pending | working | success | fail`
- `createdAt`, `updatedAt`: Date

Indexes: unique `folders.normalizedName`; unique `clients.folderId + normalizedName`; `clients.folderId + status + updatedAt`.

## Environment

`.env` is ignored and must never be committed. Required names:

- `MONGODB_URI`
- `WEBSITE_PASSWORD`
- `OPENAI_PAID_API_KEY`

The OpenAI key is read only on the server. The database credential was shared in chat and should be rotated in MongoDB Atlas.

## Run and verify

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Production checks:

```bash
npm run lint
npm run build
```

## Current decisions

- One shared password protects the site; there are no per-user accounts yet.
- Folders cannot yet be renamed or deleted, and clients cannot yet be edited except for notes and status.
- Extraction is synchronous and suitable for a normal pasted research file. Very large files should be split; the API limit is 120,000 characters.
- No live website is deployed yet.
