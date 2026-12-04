# SYP3 Client Data

Private full-stack workspace for organizing SYP3 web-design prospect research, extracting structured client records from scattered Markdown, and tracking outreach status.

## Business context

SYP3 is a planned web design business focused mainly on small businesses in India. Prospect research commonly covers interior and kitchen design, home builders, wedding venues, clinics, photographers, restaurants, and other local businesses supplied by the team.

Research files may contain business category, business name, address, Google Maps link, third-party listings, phone numbers and emails, social profiles with follower and activity evidence, listing signals, a dedicated website, and a reason to approach the business. Source files can be scattered; missing information must remain blank rather than being invented.

## What is implemented

- Password-protected single-user workspace using `WEBSITE_PASSWORD`.
- Mobile-first navbar and sidebar. The navbar filters clients by `call`, `success`, `working`, `pending`, and `fail`, each with its own color and icon. Cards in the open menu are numbered. On mobile, the navbar has a Folders button. There is no logout button. The sidebar bottom has only a folder-name field and + Create.
- Edit and delete actions use icons. Confirmations and action alerts use a bottom sheet that slides up, not the browser dialog.
- Status buttons show a moving state until MongoDB confirms the change. The folder note is at the bottom of the folder page.
- Sidebar folders such as city or batch folders. Newest folders appear first. `+ Create` stays at the bottom of the sidebar, and selecting a folder loads it in the main area. Folder names can be edited, and deleting a folder deletes its clients.
- Markdown paste area with `Extract clients`. Extraction uses OpenAI model `gpt-6-luna` through the Responses API, with `reasoning.effort` set to `low`. Do not send `temperature`: GPT-6 Luna rejects every value except the default while reasoning. The page shows progress text and a progress bar, then saves new client cards.
- Each folder has one editable folder note. Extraction appends excluded or deferred businesses, late targets, verification warnings, and other important non-card context. It does not overwrite the saved note. Save unsaved note edits before extracting.
- Client cards show the structured fields and external links. Every card can be edited or deleted, and each has `Client note` and `My note`.
- New records start in `call`. Status buttons move a card between navbar menus. The selected folder and status are stored in the page URL, so a refresh reopens the same menu. Menu buttons show saved counts. Data is stored in MongoDB and is not kept only in browser memory.
- Duplicate protection uses a normalized business-name key: lowercase, Unicode-normalized, punctuation removed, and whitespace collapsed. It is unique per folder.

## Routes and important files

- `/` — login or workspace
- `/api/auth` — create or clear the httpOnly session cookie
- `/api/folders` — list and create folders
- `/api/folders/[id]` — rename a folder, save its note, or delete the folder and its clients
- `/api/clients` — list clients for a folder and status
- `/api/clients/[id]` — update client fields, notes, and status, or delete the client
- `/api/extract` — extract clients, save new cards, and append the folder note
- `src/components/Navbar.tsx`, `Sidebar.tsx`, `Workspace.tsx`, `ClientCard.tsx`
- `src/lib/mongodb.ts`, `repositories.ts`, `openai.ts`, `auth.ts`

## MongoDB schema

Database: `clientdatasyp3`

### `folders`

- `_id`: ObjectId
- `name`: string, display name
- `normalizedName`: string, unique
- `note`: string; one shared research note for the folder. Missing values on older records are treated as empty.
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

Indexes: unique `folders.normalizedName`; unique `clients.folderId + normalizedName`; `clients.folderId + status + updatedAt`. Folders are listed newest first by `createdAt`.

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
- Extraction is synchronous and suitable for a normal pasted research file. Very large files should be split; the API limit is 120,000 characters. The Responses request omits sampling parameters and allows up to 32,000 output tokens. The raw HTTP response does not include the SDK-only `output_text` field, so the server reads `output[].content[]` items with type `output_text`.
- A folder note is appended only when the extracted note text is not already contained in the saved note, which avoids duplicating the same excluded-candidate section on a repeated paste.
- No live website is deployed yet.
