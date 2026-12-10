# SYP3 Client Data

Private full-stack workspace for SYP3 web-design prospect research. Team members paste scattered Markdown research, the app extracts structured client cards with OpenAI, saves them in MongoDB, and tracks outreach status.

## Live website

[https://clientdatasyp3.vercel.app/](https://clientdatasyp3.vercel.app/)

Repository: https://github.com/Mdk7866-gif/clientdatasyp3

## Handoff rule

After every meaningful website change, update this README, then commit and push the task to the connected GitHub repository without asking again. Do not use the no-mistakes pipeline. Do not commit `.env`, secrets, or generated dependencies. Keep this file specific to the actual code and remove stale notes. A new agent should be able to continue from this file without another explanation. The newest explicit user instruction overrides an older note here.

## Business context

SYP3 is a planned web design business focused mainly on small businesses in India. Research often covers interior and kitchen design, home builders, wedding venues, clinics, photographers, restaurants, and other local businesses supplied by the team.

A research file may contain category, business name, address, Google Maps link, third-party listings, phones and emails, social profiles with follower and activity evidence, listing signals, a dedicated website, and why to approach the business. Files can be scattered. Missing fields stay empty; never invent contacts, links, ratings, or followers.

## What is implemented

- Password login using `WEBSITE_PASSWORD`. There is no logout button anywhere.
- Mobile-first workspace. On a phone, the navbar has a **Folders** button and shows all six status buttons in two rows without horizontal scrolling. Wider screens show the statuses in one row. The workspace uses compact, readable type and wraps long names, URLs, and Markdown so they don’t widen the page.
- Sidebar folders, such as city or batch folders, are listed newest first. The bottom of the sidebar has only a folder-name field and **+ Create**. Folder rows have edit and delete icons. Deleting a folder deletes its clients.
- Navbar menus: Call, Success, Working, Thinking, Pending, and Fail. Each has its own color, icon, and saved count. **Thinking** means the client has been called and asked for time to decide whether to make a website; **Pending** means the client should be called later.
- Selected folder and status are stored in the URL (`/?folder=...&status=...`), so a refresh reopens the same menu. Data lives in MongoDB, not only in browser memory.
- **Report**, next to the open folder’s name, starts a native browser download and shows a visible **Download requested** message. If the PDF doesn’t appear in Downloads, use **Open PDF** and the browser’s Save or Share menu. The sidebar does not have a Report button. It includes the total and separate sections with counts for Call, Success, Working, Thinking, Pending, and Fail, regardless of the selected tab. It includes saved contact and research details, clickable website, Google Maps, listing, and social profile links, and `Client note`. It leaves out `My note` and the folder’s raw research note. Share the downloaded file only with intended recipients.
- Main area: paste Markdown, then **Extract clients**. A progress bar shows reading, OpenAI extraction, and saving. After completion, a bottom-sheet alert reports counts for new, updated, and skipped cards, or the error reason.
- To repair an older import, reopen the same folder, paste the original Markdown, enable **Fill missing details on existing clients**, and extract again. Matching uses the normalized business name. This fills blanks and adds missing entries without replacing saved nonempty values, outreach statuses, or either client note. Download a new report afterward; previously downloaded PDFs do not change.
- Extracted prospects become numbered client cards in `call`. Excluded, deferred, late-target, and other non-card research is appended to that folder’s note. Append does not overwrite, and an identical note block is not added twice. Save unsaved note edits before extracting.
- The folder note is at the bottom of the page. It renders as Markdown by default, with links opening in a new tab. **Edit** switches to the raw Markdown editor, and **Save folder note** writes it back.
- Client cards show the structured fields, listings, social profiles, listing signals, and why to approach. Each card has edit and delete icons, status actions, `Client note`, and `My note`.
- Status buttons show **Moving…** until MongoDB confirms the move. Folder and client deletion show an inline spinner and progress label while the request is running; failed deletes show a bottom-sheet error. Confirmations and action alerts use a bottom sheet that slides up on mobile and a centered modal on desktop. Do not use `window.alert` or `window.confirm`.
- Duplicate protection is per folder and uses a normalized business name: Unicode-normalized, lowercase, punctuation removed, and whitespace collapsed.

## OpenAI extraction

- Model: `gpt-6-luna`
- API: `POST https://api.openai.com/v1/responses`
- Reasoning effort: `medium` (set explicitly; also GPT-6 Luna's default)
- Do not send `temperature`, `top_p`, or `logprobs`. While reasoning, GPT-6 Luna rejects every temperature except the default.
- Structured output uses `text.format` with strict JSON schema. The schema returns `clients` and `folderNote`.
- Read the answer from `output[].content[]` items whose type is `output_text`. The raw HTTP response does not include the SDK-only `output_text` field.
- Maximum output tokens: 32,000. Request timeout: 180 seconds. Paste limit: 120,000 characters.
- After model extraction, `src/lib/research-markdown.ts` reads the original Markdown links, including reference links, and restores missing Maps, social, listing, and supporting links from clearly matched client headings. It preserves the original destinations and query parameters, and retains explicit rank/priority and labelled evidence. Unmatched web URLs go in the folder note instead of being assigned to a guessed client. The importer does not look up missing URLs.

## Routes and files

- `/` — login or workspace
- `/api/auth` — create the httpOnly session cookie
- `/api/folders` — list and create folders
- `/api/folders/[id]` — rename, save the note, or delete the folder and its clients
- `/api/folders/[id]/report` — signed-in PDF download generated by `src/lib/folder-report.ts` from saved folder clients; not cached. `?preview=1` opens the same report inline.
- `/api/clients` — list clients, or return status counts with `counts=1`
- `/api/clients/[id]` — update fields, notes, and status, or delete the client
- `/api/extract` — extract, save new cards, optionally fill gaps on matching cards, and append the folder note
- `src/components/Navbar.tsx`, `Sidebar.tsx`, `Workspace.tsx`, `ClientCard.tsx`, `FolderNote.tsx`, `DialogProvider.tsx`
- `src/lib/mongodb.ts`, `repositories.ts`, `openai.ts`, `auth.ts`

## MongoDB schema

Database: `clientdatasyp3`

### `folders`

- `_id`: ObjectId
- `name`: string, display name
- `normalizedName`: string, unique
- `note`: string; one Markdown research note for the folder. Missing values on older records are empty.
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
- `status`: `call | pending | thinking | working | success | fail`
- `createdAt`, `updatedAt`: Date

Indexes: unique `folders.normalizedName`; unique `clients.folderId + normalizedName`; `clients.folderId + status + updatedAt`.

## Environment

`.env` is ignored and must never be committed. Required names:

- `MONGODB_URI`
- `WEBSITE_PASSWORD`
- `OPENAI_PAID_API_KEY`

The OpenAI key is read only on the server. The database credential was shared in chat and should be rotated in MongoDB Atlas.

## Run

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Check with `npm test`, `npm run lint`, and `npm run build`. The import tests cover source links, record boundaries, and gap-filling without overwriting saved data.

## Current decisions

- One shared password protects the site. There are no user accounts and no logout control.
- Frontend is Next.js App Router, TypeScript, and Tailwind. Backend routes are Next.js route handlers. Database is MongoDB. No separate backend service.
- Extraction is synchronous. Split very large research files.
