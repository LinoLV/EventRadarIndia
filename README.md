# EventRadarIndia

**India is happening. Find your next experience.**

EventRadarIndia is a free, community-powered events discovery platform for India. Anyone can browse events
and anyone can submit an event — no account, no login, no cost.

- Website: static React app hosted on **GitHub Pages**
- Data: JSON files committed to the repository (no database)
- Moderation: **GitHub issues → pull requests → human approval → merge**
- Intake: a small **Cloudflare Worker** holds a fine-grained GitHub token server-side, so visitors never touch GitHub
- Automation: **GitHub Actions** validate every submission and deploy the site

---

## Table of contents

1. [What EventRadarIndia does](#what-eventradarindia-does)
2. [Architecture](#architecture)
3. [How anonymous submissions work](#how-anonymous-submissions-work)
4. [Run locally](#run-locally)
5. [Repository administrator setup guide](#repository-administrator-setup-guide)
6. [How admins review and approve events](#how-admins-review-and-approve-events)
7. [How to add events manually](#how-to-add-events-manually)
8. [Event data schema](#event-data-schema)
9. [GitHub Actions workflows](#github-actions-workflows)
10. [SEO and routing on GitHub Pages](#seo-and-routing-on-github-pages)
11. [Security and privacy](#security-and-privacy)
12. [Testing](#testing)
13. [How to report issues](#how-to-report-issues)
14. [How to contribute](#how-to-contribute)
15. [Known limits](#known-limits)
16. [License](#license)

---

## What EventRadarIndia does

**For visitors**

- Homepage with hero search, trending events, categories, cities and upcoming events.
- Event explorer: search by title or description, filter by city, state, category, date, free/paid and online/offline/hybrid, sort by upcoming date.
- Event detail pages with date, time, venue, address, price, organizer, registration button, share button, related events and a report link.
- City landing pages (`/cities/bengaluru`) and category landing pages (`/categories/festivals`).
- No accounts, no cookies, no invasive tracking.

**For organizers (anyone)**

- One form on `/submit`. About two minutes. No GitHub account.
- Client-side validation with clear messages, URL checks, date checks, state dropdown, city suggestions, preview, consent checkbox and basic anti-spam.
- Every submission is reviewed by a moderator before it appears on the site.

**For moderators**

- Each submission becomes a pull request labelled `event-submission` and `needs-review`.
- Automated checks validate the schema, dates, links and duplicates.
- A moderator adds `approved` and merges to publish, or adds `rejected` to close, or `needs-review` to request changes.

---

## Architecture

```
Browser (GitHub Pages, static)
   │  Submit form → POST JSON
   ▼
Cloudflare Worker  worker/src/index.js        (holds fine-grained GitHub token as a secret)
   │  POST /repos/{owner}/{repo}/issues
   ▼
GitHub Issue  "[Event Submission] Title - City"   label: event-submission
   │  issues: [opened, labeled]
   ▼
GitHub Actions  .github/workflows/process-event-submission.yml
   │  scripts/process-submission.ts  → validate, sanitize, duplicate check, build pending JSON
   │  git checkout -b submission/<id> → commit pending-events/<id>.json → push → gh pr create
   ▼
Pull Request  labels: event-submission, needs-review
   │  pull_request: [opened, synchronize, reopened, labeled, unlabeled]
   ▼
GitHub Actions  .github/workflows/validate-event.yml
   │  scripts/validate-pr.ts (schema, dates, URLs, duplicates, file-name rules)
   │  scripts/pr-labels.ts, scripts/moderation-label.ts (labels + comments)
   ▼
Moderator adds `approved` → merges PR into main
   │  push: main
   ▼
GitHub Actions  .github/workflows/deploy.yml
   │  scripts/promote-events.ts     pending-events/<id>.json → src/data/events/<id>.json (status "approved")
   │  scripts/validate-events.ts    validate whole dataset
   │  scripts/generate-seo.ts       public/robots.txt + public/sitemap.xml
   │  npm run build                 Vite build of the React app
   │  cp dist/index.html dist/404.html, touch dist/.nojekyll
   │  actions/upload-pages-artifact → actions/deploy-pages
   ▼
GitHub Pages  →  public website
```

Key folders:

| Path | Purpose |
| --- | --- |
| `src/` | React + Vite + TypeScript frontend (pages, components, shared logic in `src/lib/`) |
| `src/data/events/*.json` | Published events (the only source of truth for the website) |
| `pending-events/*.json` | Submitted events waiting for moderation; **never** bundled into the site |
| `scripts/` | Node/TypeScript automation: validation, submission processing, promotion, SEO |
| `worker/` | Cloudflare Worker for anonymous intake (with its own README) |
| `.github/workflows/` | `validate-event.yml`, `process-event-submission.yml`, `deploy.yml` |
| `tests/` | Vitest tests for validation, filtering, search, payloads, moderation, workflows and scripts |

The build inlines only `src/data/events/*.json` (via `import.meta.glob`). Files in `pending-events/` are not
in `src/`, so the website cannot show unapproved events.

---

## How anonymous submissions work

1. A visitor fills the form on `/submit`. No account and no GitHub login.
2. The form validates the fields in the browser (`src/lib/validation.ts`) and builds a JSON payload.
3. The browser sends the payload to the intake worker (`VITE_SUBMISSION_ENDPOINT/submit`).
   The worker checks the origin, size, honeypot field, minimum fill time and (optional) rate limit, validates the
   fields again, and opens a GitHub issue with label `event-submission`. The GitHub token is a worker secret. It
   is never sent to the browser.
4. The `Process event submission` workflow reads the issue body, validates it again with the same rules,
   generates a unique event id, writes `pending-events/<id>.json`, pushes a new branch `submission/<id>`, and opens a
   pull request titled `[Event Submission] Event Name - City` with a moderation summary and labels
   `event-submission` + `needs-review`.
   - Invalid submissions get a comment with the field errors and the `needs-review` label. No PR is created.
   - Possible duplicates get the `duplicate` label and a comment. No PR is created.
5. The `Validate event pull requests` workflow validates every PR that touches event files and queues it for review.

**No token exists in the frontend bundle.** The only browser-visible variables are `VITE_GITHUB_REPO`,
`VITE_SITE_URL` and `VITE_SUBMISSION_ENDPOINT`.

**The submitter email** is used for moderation contact only. The worker includes it in the intake issue so a
moderator can ask questions. The processing script **removes** it before writing `pending-events/<id>.json`, so it
never appears in event data, in the pull request body, or on the website. The website form tells visitors that
the email is not published on the event page.

> **Fallback when the worker is not deployed:** if `VITE_SUBMISSION_ENDPOINT` is empty, the submit form opens a
> prefilled GitHub issue URL instead. That fallback asks the visitor to sign in to GitHub. Deploy the worker for
> fully anonymous intake. The site tells the visitor clearly when the fallback is in use.

---

## Run locally

Requirements: Node 20 or newer, npm.

```bash
npm install
npm run dev            # http://localhost:5173
npm test               # run the test suite
npm run typecheck      # TypeScript check
npm run build          # production build into dist/
npm run preview        # serve the built site locally
```

Useful scripts:

```bash
npm run validate:events    # validate every event JSON file in src/ and pending-events/
npm run seo                # generate public/robots.txt and public/sitemap.xml
# SITE_URL=https://your-name.github.io/your-repo npm run seo

# Simulate a submission issue (prints metadata, writes pending-events/<id>.json and .submission/):
#   set ISSUE_BODY to a body built by src/lib/submission.ts buildIssueBody(), then run:
#   npx tsx scripts/process-submission.ts
```

Local environment variables (optional, create `.env.local`; **never put secrets here**):

```env
VITE_GITHUB_REPO=your-username/eventradarindia
VITE_SUBMISSION_ENDPOINT=https://your-worker.workers.dev
VITE_SITE_URL=http://localhost:5173
```

Without `VITE_SUBMISSION_ENDPOINT`, the form uses the GitHub issue fallback.

---

## Repository administrator setup guide

Follow these steps once after you create the repository.

### 1. Create and push the repository

```bash
git init
git add .
git commit -m "Initial EventRadarIndia site"
git branch -M main
git remote add origin https://github.com/<owner>/<repo>.git
git push -u origin main
```

Use a public repository. GitHub Pages on free accounts requires a public repository.

### 2. Configure GitHub Pages

1. Go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Save. The next push to `main` (or a manual run of **Deploy to GitHub Pages**) publishes the site.

The workflow computes the base path automatically:

- Project site `https://<owner>.github.io/<repo>/` → `VITE_BASE_PATH=/<repo>/`
- User site `<owner>/<owner>.github.io` → `VITE_BASE_PATH=/`

### 3. Required repository settings

| Setting | Value | Why |
| --- | --- | --- |
| **Settings → Actions → General → Workflow permissions** | *Read and write permissions* (the workflows declare their own exact permissions) | `process-event-submission.yml` pushes a branch and creates a PR; `deploy.yml` commits promoted events |
| **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests** | On | The submission workflow opens pull requests |
| **Settings → Pages → Source** | GitHub Actions | Deploys the static build |
| **Settings → Branches → Branch protection for `main`** (recommended) | Require a pull request before merging; require status check *Validate event pull requests* | No one, including bots, can push event data to `main` directly |
| **Settings → Pages → Enforce HTTPS** | On | Secure links |

Optional but recommended: protect `main` from direct pushes. The bot only ever pushes to `submission/<id>`
branches and creates PRs, so branch protection is compatible with the workflow. The one exception is the deploy
workflow, which commits promoted events back to `main`. If `main` is protected against bot pushes, allow the
`github-actions[bot]` or remove that commit step and promote events during the PR instead (see
[Known limits](#known-limits)).

### 4. Create labels

The workflow creates any missing labels, but you can create them now under **Issues → Labels**:

| Label | Colour | Meaning |
| --- | --- | --- |
| `event-submission` | `fb923c` | PR or issue came from an event submission |
| `needs-review` | `0e8a16` | Waiting for a moderator |
| `approved` | `16a34a` | Moderator approved; safe to merge |
| `rejected` | `b60205` | Moderator rejected; PR is closed |
| `duplicate` | `6e7781` | Possible duplicate event |
| `report` | `d4a72c` | Issue is a report about an event |

### 5. Deploy the anonymous intake worker

Full instructions are in [`worker/README.md`](worker/README.md). Short version:

1. Create a **fine-grained personal access token** limited to this repository with **Issues: Read and write**
   only (Metadata: Read-only is added automatically). Nothing else.
2. Edit `worker/wrangler.toml`: set `GITHUB_REPO` and `ALLOWED_ORIGINS`.
3. Store the token as a worker secret — never in a file or commit:

   ```bash
   wrangler login
   wrangler secret put GITHUB_TOKEN --config worker/wrangler.toml
   wrangler deploy --config worker/wrangler.toml
   ```
4. Optional: create a KV namespace for per-IP rate limiting and bind it as `RATE_LIMIT` in `wrangler.toml`.
5. In the GitHub repository, open **Settings → Secrets and variables → Actions → Variables** and add:

   | Variable | Example |
   | --- | --- |
   | `VITE_SUBMISSION_ENDPOINT` | `https://eventradarindia-intake.your-subdomain.workers.dev` |
   | `VITE_GITHUB_REPO` | `your-username/eventradarindia` |

   `VITE_SITE_URL` is optional; the deploy workflow derives it.

6. Run **Actions → Deploy to GitHub Pages → Run workflow**.

If you skip this step, the site still works, and the submit form falls back to a prefilled GitHub issue, which
requires the visitor to have a GitHub account.

### 6. Configure GitHub Actions

No extra configuration is needed for the three workflows. They use the automatic `secrets.GITHUB_TOKEN` with
minimal per-workflow permissions. Third-party actions are pinned to exact version tags
(`actions/checkout@v4.2.2`, `actions/setup-node@v4.1.0`, `actions/configure-pages@v5.0.0`,
`actions/upload-pages-artifact@v3.0.1`, `actions/deploy-pages@v4.0.5`).

---

## How admins review and approve events

1. A visitor submits the form → the worker opens a GitHub issue → the workflow opens a pull request.
2. Open the repository's **Pull requests**. Filter by label `needs-review`.
3. Open the PR and read the description: event name, city and state, date, category, registration link,
   organizer, submission timestamp and automated validation results. The `Validate event pull requests` check
   must be green.
4. Check the event yourself:
   - details are accurate and complete,
   - the registration link opens the event,
   - no spam, fraud or misleading content,
   - no duplicate of an existing event (filter by `duplicate`).
5. Choose an action:
   - **Approve and publish:** add the `approved` label, then **merge** the PR. The workflow removes `needs-review`
     when you add `approved`. On merge, the deploy workflow promotes the event to `src/data/events/` and republishes
     the site.
   - **Request changes:** add the `needs-review` label again (this removes `approved`), and leave a comment.
   - **Reject:** add the `rejected` label. The workflow comments and closes the PR.
   - **Duplicate:** add the `duplicate` label. If it is not a duplicate, remove the label and approve.
6. Never merge a PR whose validation check failed. If the event is good but the check failed, ask the submitter to
   resubmit, or fix the file and push to the branch.

The submission issue is linked in the PR description. Commenting on the issue does not notify the submitter
unless they watch GitHub; use the email in the issue if contact is needed.

---

## How to add events manually

### Option A: open a pull request (recommended)

1. Copy an existing file in `src/data/events/` and edit it, or create `src/data/events/<id>.json`.
2. Rules:
   - The file name must equal the `id` field plus `.json`.
   - `id` is a lowercase slug, 3–91 characters, letters, digits and hyphens.
   - `status` must be `"approved"`.
   - `submittedAt` is an ISO timestamp (`2027-01-01T10:00:00Z`).
   - `timezone` must be `"Asia/Kolkata"`.
   - Category must be one of the 12 categories. State must be an Indian state or union territory.
   - `startDate`/`endDate` use `YYYY-MM-DD`; times use 24-hour `HH:MM`.
   - `registrationUrl` must be a full `http(s)` link.
   - Do **not** add `organizerEmail` or `submitterEmail`. The validator rejects email fields.
3. Open a pull request. The validation workflow checks the file.

### Option B: merge a pending submission

Approve the submission PR as described above.

### Check locally

```bash
npm run validate:events
```

---

## Event data schema

Each published event is one JSON file in `src/data/events/`:

```json
{
  "id": "kochi-winter-carnival-kochi-20270205-abc123",
  "title": "Kochi Winter Carnival",
  "description": "Three days of parades, street performances, food stalls and a floating stage by the sea.",
  "category": "Festivals",
  "city": "Kochi",
  "state": "Kerala",
  "venue": "Marine Drive Walkway",
  "address": "Marine Drive, Ernakulam, Kochi 682031",
  "startDate": "2027-02-05",
  "endDate": "2027-02-07",
  "startTime": "10:00",
  "endTime": "22:00",
  "timezone": "Asia/Kolkata",
  "eventType": "offline",
  "priceType": "free",
  "price": null,
  "registrationUrl": "https://example.com/kochi-winter-carnival",
  "imageUrl": "https://example.com/banner.jpg",
  "organizer": "Kochi Cultural Forum",
  "organizerWebsite": "https://example.com/kcf",
  "additionalInfo": "Family friendly. Free entry.",
  "status": "approved",
  "submittedAt": "2027-01-01T10:00:00Z",
  "featured": true
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Lowercase slug; must match the file name |
| `title` | yes | 5–120 characters |
| `description` | yes | 30–4000 characters |
| `category` | yes | One of the 12 categories in `src/lib/taxonomy.ts` |
| `city` | yes | 2–60 characters |
| `state` | yes | Indian state or union territory |
| `venue` | yes | Venue name or online platform |
| `address` | no | Up to 240 characters |
| `startDate`, `endDate` | yes | `YYYY-MM-DD`; end ≥ start; pending events must start today or later |
| `startTime`, `endTime` | no | `HH:MM`, 24-hour; end after start on the same day |
| `timezone` | yes | `Asia/Kolkata` |
| `eventType` | yes | `online`, `offline` or `hybrid` |
| `priceType`, `price` | yes | `free` (price `null`) or `paid` (price optional number) |
| `registrationUrl` | yes | Full `http(s)` link |
| `imageUrl` | no | Full `http(s)` link; a fallback gradient is shown if missing |
| `organizer` | yes | 2–100 characters |
| `organizerWebsite` | no | Full `http(s)` link |
| `additionalInfo` | no | Up to 1000 characters |
| `status` | yes | `pending` in `pending-events/`, `approved` in `src/data/events/` |
| `submittedAt` | yes | ISO timestamp |
| `featured` | no | `true` shows the event in Trending |

Expired events (`endDate` before today in IST) are hidden from the homepage, explorer, city and category pages
and from related events. Their detail page still opens, with an "This event has ended" notice and a disabled
registration button.

---

## GitHub Actions workflows

| Workflow | Trigger | Permissions | What it does |
| --- | --- | --- | --- |
| `process-event-submission.yml` | `issues: [opened, labeled]` | `contents: write`, `pull-requests: write`, `issues: write` | Parses the submission issue, validates it, writes `pending-events/<id>.json`, pushes `submission/<id>`, opens the PR. Comments errors/duplicates on the issue. Never pushes to `main`. |
| `validate-event.yml` | `pull_request: [opened, synchronize, reopened, labeled, unlabeled]` | `contents: read`, `pull-requests: write`, `issues: write` | Validates changed event files, checks duplicates and file names, applies labels/comments, applies approval/rejection rules. Fails the check on invalid PRs. |
| `deploy.yml` | `push: [main]`, `workflow_dispatch` | build: `contents: write`; deploy: `pages: write`, `id-token: write` | Runs tests, promotes approved pending events, validates data, generates SEO files, builds, adds `404.html`, deploys to GitHub Pages. |

Concurrency groups stop duplicate runs for the same issue or PR.

---

## SEO and routing on GitHub Pages

- Clean URLs (`/events/<id>`, `/cities/<city>`, `/categories/<category>`) use React Router with `basename`
  set to the base path.
- `dist/404.html` is a copy of `dist/index.html`, so GitHub Pages serves the app for any direct link or refresh.
  No server-side rewrites are needed.
- Each page sets its own title, description, canonical link, Open Graph and Twitter tags
  (`src/lib/seo.ts`).
- Event pages include Schema.org `Event` JSON-LD with dates, location, attendance mode and offers. City and
  category pages include `BreadcrumbList` JSON-LD.
- `public/robots.txt` and `public/sitemap.xml` are generated at build time with the correct public URL.
- City pages (`/cities/bengaluru`) and category pages (`/categories/technology-startups`) target searches like
  "events in Bengaluru", "tech events in India" and "concerts in Mumbai". `EventRadarIndia` never renders
  location-specific spam pages without events; empty city pages show a clear empty state.

---

## Security and privacy

- **No GitHub token in the frontend.** Only `VITE_SUBMISSION_ENDPOINT` is public.
- **Worker token** is a fine-grained PAT with `Issues: Read and write` on one repository, stored with
  `wrangler secret put`. The worker cannot push code, merge PRs or edit workflows.
- **No visitor GitHub authentication** for event submissions. Visitors never run untrusted code.
- **Input sanitization:** every field is trimmed, control characters and angle brackets are removed, and lengths
  are capped in the browser, the worker and the processing script. URLs must be `http(s)` with a valid host.
  The frontend renders text through React (escaped).
- **No database injection surface:** data is parsed as JSON and validated against a strict schema.
- **Anonymous users cannot touch `main`.** The processing workflow only pushes `submission/<id>` branches and
  opens PRs. `validate-event.yml` has read-only contents access.
- **Moderation cannot be bypassed:** the website only bundles `src/data/events/*.json`. Pending files are never
  displayed. Approval requires a human to add `approved` and merge.
- **Email privacy:** emails are accepted only in the intake issue (for moderator contact), removed before any
  event file is written, and explicitly rejected by the event schema validator (`organizerEmail`/`submitterEmail`
  are forbidden in event files). They are never shown on the website.
- **Spam protection:** honeypot field, minimum form fill time, per-browser submission limit, optional per-IP rate
  limit in the worker, duplicate detection, and human review before publishing.
- **Report mechanism:** event pages link to a prefilled GitHub report issue; `/report` provides a form that
  opens a public report issue.

---

## Testing

```bash
npm test
```

Test files:

| File | Covers |
| --- | --- |
| `tests/validation.test.ts` | Field validators, required fields, invalid dates and times, invalid URLs, price rules, sanitization, id generation, pending record building, email rejection in stored records, duplicate detection |
| `tests/eventUtils.test.ts` | Expiry, city/state/category/price/type/date filters, search (title and description), sorting, formatting, related events |
| `tests/submission.test.ts` | Issue title/body generation, JSON payload round-trip and safety, PR description fields, pending payload generation, fallback URLs |
| `tests/moderation.test.ts` | Moderation label rules: approve, reject, duplicate, request changes, queue, no auto-approval |
| `tests/workflows.test.ts` | Workflow triggers, least-privilege permissions, PR creation flags, action pinning, absence of tokens in workflows and frontend, worker token handling, templates, README sections |
| `tests/scripts.test.ts` | End-to-end runs of the scripts: invalid submission, good submission, duplicate submission, PR validation (valid, invalid JSON, wrong file name, unexpected files, duplicates), promotion to published data, SEO generation, email leak detection |

The test suite runs in the deploy workflow before every build.

For manual checks: the layout is mobile-first with responsive breakpoints at `sm`, `md`, `lg` and `xl`. Test the
homepage, event explorer filters (open the Filters drawer on a small screen), the submit form and its preview,
an event detail page, and `/cities/kochi`.

---

## How to report issues

- **Problem with an event?** Use the **Report this event** link on the event page, or the `/report` page. This
  opens a public GitHub issue with the `report` label.
- **Bug in the website or automation?** Open a GitHub issue on the repository.
- **Security problem?** Use GitHub's private vulnerability reporting instead of a public issue.

---

## How to contribute

1. Fork the repository and create a branch.
2. Run `npm install` and `npm test`.
3. Make your change. Keep it small and focused.
4. Run `npm run typecheck`, `npm test` and `npm run build`.
5. Open a pull request. Non-event changes do not need event files.

Ways to help:

- Add missing events (use the website or a manual event PR).
- Fix event details that changed.
- Improve the UI, accessibility, documentation or tests.
- Add a new city or category idea through an issue.

---

## Known limits

- **Anonymous intake needs the worker.** Without it, the fallback requires a GitHub account. This is a GitHub
  platform limit: unauthenticated issue creation is not possible.
- **The intake issue is public.** The submitter email is in that issue for moderator contact. It is removed from
  event data and never published on the site. If a project needs fully private email handling, deploy the worker
  with a small private store of your own.
- **The deploy workflow pushes a promotion commit to `main`.** If you protect `main` against bot pushes, allow
  `github-actions[bot]` to push, or move promotion into the PR so that `main` only ever receives reviewed
  content.
- **Seed events are examples.** They use placeholder registration links (`example.com`) and placeholder images
  (`picsum.photos`). Replace or remove them for a real launch.
- **The report flow uses GitHub issues**, so reporting asks the reporter to sign in to GitHub. Submitting events
  does not.

---
