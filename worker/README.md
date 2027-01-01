# EventRadarIndia anonymous intake worker

This small Cloudflare Worker lets visitors submit events **without a GitHub account**.

It holds a fine-grained GitHub token as a server-side secret and opens an issue in the public repository.
The issue triggers the `process-event-submission` GitHub Action, which validates the event and opens a
pull request for a moderator. The token never reaches the browser.

## What you need

- A free Cloudflare account.
- A GitHub **fine-grained personal access token** limited to your EventRadarIndia repository with these permissions only:
  - **Issues: Read and write**
  - **Metadata: Read-only** (added automatically)
- Nothing else. The worker cannot push code, merge pull requests or change workflows.

## Setup

```bash
npm install -g wrangler
wrangler login

# 1. Edit worker/wrangler.toml: set GITHUB_REPO and ALLOWED_ORIGINS.
# 2. Store the token as a secret (never in a file):
wrangler secret put GITHUB_TOKEN --config worker/wrangler.toml

# 3. Deploy:
wrangler deploy --config worker/wrangler.toml
```

Wrangler prints the worker URL, for example `https://eventradarindia-intake.<your-subdomain>.workers.dev`.

## Connect the website

Set these repository variables (Settings → Secrets and variables → Actions → Variables):

| Variable | Example value |
| --- | --- |
| `VITE_SUBMISSION_ENDPOINT` | `https://eventradarindia-intake.your-subdomain.workers.dev` |
| `VITE_GITHUB_REPO` | `your-username/eventradarindia` |
| `VITE_SITE_URL` | `https://your-username.github.io/eventradarindia` |

The deploy workflow passes them to the Vite build. The next deploy connects the form to the worker.

## Optional rate limiting

Create a KV namespace and bind it as `RATE_LIMIT` in `wrangler.toml` (see the comments there).
Without KV, the worker still enforces origin checks, input validation, a honeypot field and a
minimum fill time.

## Test the worker

```bash
curl -X POST "https://<worker-url>/submit" \
  -H "Content-Type: application/json" \
  -H "Origin: https://your-username.github.io" \
  -d '{"startedAt": 1, "website": "", "submission": {"title": "Test event in Kochi", "description": "A long enough description for the test event submission.", "category": "Community Events", "city": "Kochi", "state": "Kerala", "venue": "Marine Drive", "startDate": "2027-06-12", "endDate": "2027-06-12", "eventType": "offline", "priceType": "free", "registrationUrl": "https://example.com/test", "organizer": "Test Organizer", "submitterEmail": "you@example.com"}}'
```

A successful response looks like `{"ok":true,"issueUrl":"https://github.com/.../issues/12","issueNumber":12}`.

## Without the worker

If `VITE_SUBMISSION_ENDPOINT` is empty, the submit form falls back to opening a prefilled GitHub issue.
That fallback requires the visitor to have a GitHub account. Deploy the worker for fully anonymous intake.
