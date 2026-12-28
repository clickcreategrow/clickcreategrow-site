# Automatic website previews

One Cloudflare Worker that turns a "Get website preview" request into a private, playable website and emails the link. It runs on Cloudflare, so no computer has to be on.

Form → `/api/preview` → this Worker → AI writes the words → our own designs draw the pages → link emailed.

Nothing here is deployed yet. Do the steps below in order.

## Setup

1. **Google Places key.** In Google Cloud: new project, turn on billing, enable "Places API (New)", create a key restricted to that API. Set a budget alert and a daily quota.
2. **Claude API key** from platform.claude.com, with prepaid credit. The writing model, Claude Opus 5.6, needs the account's normal 30-day data retention.
3. **Workers Paid** in Cloudflare ($5 a month). Needed to email anyone other than a verified address.
4. **Email sending.** Cloudflare > Compute > Email Service > Email Sending > Onboard domain > clickcreategrow.com. It adds MX and SPF on `cf-bounce.clickcreategrow.com`, DKIM on `cf-bounce._domainkey`, and a DMARC record only if none exists. Email Routing's own records are separate, so forwarding contact@ keeps working. Send a test to contact@ before and after. The DMARC record is `p=reject`: mail sent as contact@ from ordinary Gmail may then be refused.
5. **Turnstile** widget for clickcreategrow.com and the site's pages.dev preview address.
6. **R2** bucket `clickcreategrow-media`, private. Uncomment the R2 and Images blocks in `wrangler.toml`.
7. Secrets, then deploy:
   ```
   npx wrangler secret put GOOGLE_PLACES_KEY
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler secret put TURNSTILE_SECRET
   npx wrangler deploy
   ```
8. **Preview addresses.** Add a proxied `*` DNS record (AAAA `100::`) and uncomment `routes` in `wrangler.toml`. Names that aren't previews pass straight through. Check www, the site and email afterwards.
9. **Site binding.** Pages project > Settings > Bindings: service binding `PREVIEWS` → `clickcreategrow-previews`.

Until the AI key and the bot check exist, `/start` answers 503 and the form keeps its "we'll email you within 72 hours" path. Without the Google key only the name search and Google photos are off.

## What the site sends

`POST /api/preview` with the same JSON as `/api/lead`, plus `turnstile` (token), and optionally `placeId` and `about`. Answers `{ ok, url }`; send the visitor to `url`. 403 bot check, 429 limits, 503 not set up.

`GET /api/places?q=&s=` answers `{ ok, places: [{ placeId, name, where, trade }] }`. Show "Google Maps" with the results.

## Rules built in

- Google info and photos are loaded live, credited, and never stored or given to the AI. Only the place ID is kept.
- The AI may use only facts the owner gave. Claims are checked, rewritten once, then swapped for a safe line.
- Previews: noindex, private key, forms off, 14 days, then a "bring it back" page. Everything is erased at 30 days.
- Before a paid customer's 30 days are up, copy their files from `leads/` to `customers/<site slug>/`. This step is manual today.

## Settings (`wrangler.toml`)

`MONTHLY_CAP_USD`, `APPROVE_FIRST` (0 = fully automatic), `PER_DAY`, `PER_VISITOR_DAY`, `KEEP_DAYS`, `DELETE_DAYS`, `GOOGLE_VIEWS_MONTH`, `GOOGLE_CUSTOMER_PHOTOS`. Optional `CHECKOUT_URL`: a Stripe Payment Link for "I want this one". Without it the button emails the owner.

## Tests

```
npm test                    # unit tests
npm run dev                 # local copy on port 8787, sample answers, no real AI, Google or email
node test/layout.mjs        # every design, 320 to 3840 px (needs npm run dev)
node test/fake-google.mjs & node test/flow.mjs   # full flow, starts its own local copies
node demo/build.mjs /tmp/demo                    # clickable samples as plain files
```

Not covered by tests: the real Claude, Google, Turnstile, R2 and email services.

## Not built

Expiry reminder email (needs a mailing address and opt-out), Stripe checkout, turning a preview into the paid site.
