# Automatic website previews

One Cloudflare Worker that turns a "Get website preview" request into a private, playable website and emails the link. It runs on Cloudflare, so no computer has to be on.

Form → `/api/preview` → this Worker → AI writes the words → our own designs draw the pages → link emailed.

The test version is deployed on its own workers.dev address. The live website is not connected to it.

The site calls `/api/preview` first and sends `/api/lead` only when it gets no preview link back. This Worker then sends our one "New preview" email itself (`src/email.js`), so nobody gets two. The form may include an optional `phone`.

`/test/trades` holds what the AI made of 968 kinds of businesses. To check again after changing the page rules, raise `ROUND` in `src/index.js` (about $1.80 for all of them). Before launch, delete `/test/made-up`, `/test/trades`, `src/made-up.js` and `src/trade-list.js`.

## First test (free Cloudflare plan, website untouched)

`wrangler.toml` ships in test mode: `TEST = "1"`. The Worker answers only on its own workers.dev address, at `/test`, behind a password. All email goes to `OWNER_EMAIL`, AI spending stops at $4, and nothing connects it to the website.

1. Cloudflare > Workers & Pages > Create application > GitHub > `clickcreategrow-site`. Name `clickcreategrow-previews` (must match `wrangler.toml`), production branch = the pull request's branch, root directory `previews-worker`, deploy command `npx wrangler deploy`. After this every push to that branch redeploys the test Worker.
2. Worker > Settings > Variables and Secrets > Add, type Secret: `ANTHROPIC_API_KEY` (key scoped to one workspace, not the organization) and `TEST_PASSWORD` (8+ characters). Deploy. Secrets stay through later deploys, so the key is pasted once.
3. Open `https://clickcreategrow-previews.<account>.workers.dev/test`.

The build runs in a Durable Object, which has 30 seconds of computing time on the free plan too. The front Worker has 10 ms there, so keep heavy work out of it. The test page takes a logo and photos (R2 bucket `clickcreategrow-media`, Images binding: 5,000 sizes a month free, then an error, never a charge). `/test/made-up/<name>` builds each business in `src/made-up.js` once with the real AI; delete that route and file before launch.

To launch, set `workers_dev = false`, `TEST = "0"`, `MONTHLY_CAP_USD = "20"`, point the build at `main`, and do the setup below.

## Setup for launch

1. **Google Places key, set up so it can't cost anything. Optional, can be added any time after launch.** Without it the form is plain typing and previews use uploads and stock photos. Adding the secret turns search and Google info on with no other change.
   - Google may ask for a one-time validation prepayment at signup (we were asked for $30). Google says it isn't a fee: it becomes account credit and the unused part can be refunded. https://docs.cloud.google.com/billing/docs/how-to/payment-methods
   1. In Google Cloud, on the free trial: new project used only for this, enable only "Places API (New)", create a key restricted to that API. While the trial lasts (90 days), Google doesn't charge the card. When it ends, Google stops until the account is upgraded; it never upgrades by itself.
   2. Google Maps Platform > Quotas > Places API (New), "per day" rows. Google may not allow editing these during the trial. In that case, do it right after upgrading and keep the key out of the Worker until it is done:

      | Request | Per day | Most in 31 days | Free each month |
      |---|---|---|---|
      | AutocompletePlaces | 310 | 9,610 | 10,000 |
      | GetPlace | 31 | 961 | 1,000 |
      | GetPhotoMedia | 31 | 961 | 1,000 |
      | SearchText, SearchNearby, anything else | 0 | 0 | not used |

   3. Billing > Budgets & alerts: budget of $1 for the project, email at 1%, 50% and 100%. This only warns; the quotas are what stop requests.
   4. The Worker's own limits (`GOOGLE_*_DAY`) sit just under these and stop first. Google can change its free amounts, so check them before raising anything.
2. **Claude API key** from platform.claude.com, with prepaid credit. The writing model, Claude Opus 5.6, needs the account's normal 30-day data retention.
3. **Workers Paid** in Cloudflare ($5 a month). Needed to email anyone other than a verified address.
4. **Email sending.** Cloudflare > Compute > Email Service > Email Sending > Onboard domain > clickcreategrow.com. It adds MX and SPF on `cf-bounce.clickcreategrow.com`, DKIM on `cf-bounce._domainkey`, and a DMARC record only if none exists. Email Routing's own records are separate, so forwarding contact@ keeps working. Send a test to contact@ before and after. The DMARC record is `p=reject`: mail sent as contact@ from ordinary Gmail may then be refused.
5. **Turnstile** widget for clickcreategrow.com and the site's pages.dev preview address.
6. **R2** bucket `clickcreategrow-media` (private) already exists. Uncomment the R2 and Images blocks in `wrangler.toml`.
7. Secrets, then deploy:
   ```
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler secret put TURNSTILE_SECRET
   npx wrangler deploy
   # later, when there is a Google key:
   npx wrangler secret put GOOGLE_PLACES_KEY
   ```
8. **Preview addresses.** Add a proxied `*` DNS record (AAAA `100::`) and uncomment `routes` in `wrangler.toml`. Names that aren't previews pass straight through. Check www, the site and email afterwards.
9. **Site binding.** Pages project > Settings > Bindings: service binding `PREVIEWS` → `clickcreategrow-previews`.

Until the AI key and the bot check exist, `/start` answers 503 and the form keeps its "we'll email you within 72 hours" path. Without the Google key only the name search and Google photos are off.

## What the site sends

`POST /api/preview` with the same JSON as `/api/lead`, plus `turnstile` (token), and optionally `placeId` and `about`. Answers `{ ok, url }`; send the visitor to `url`. 403 bot check, 429 limits, 503 not set up.

`GET /api/places?q=&s=` answers `{ ok, places: [{ placeId, name, where, trade }] }`. Show "Google Maps" with the results.

## Rules built in

- `photos` from the form decides the pictures: `stock`; `own` (only their files, empty spots close up); `google` or `google+own` (live from Google, stock only where Google has too few or today's free limit is used up). If nothing usable arrives, stock is used.
- The free preview is the home page only, whatever pages the form sends (`pages` is optional). The code for more pages stays: `makeBrief(lead, { full: true })` builds every page, for the paid site.
- Google info and photos are loaded live, credited, and never stored or given to the AI. Only the place ID is kept.
- The home page runs: opening, facts the owner gave, services with matching photos, how it works, about, photos, Google info, map, common questions, contact. Each design has its own order and look (`ORDER` in `render.js`). A section with nothing true to say disappears.
- The AI picks which stock photo shows which service, from the list for that trade, or none. The services, steps and questions are ordinary for the trade; the owner can change every line.
- One finished look per preview (`src/looks.js`), picked in code from the trade guide: layout, first screen, section order, lettering, colors. Logo colors win, then typed colors, then the guide. The page has no editing controls: the owner can say "Get this website" or "Change something" (a text box that emails the business inbox).
- A trade typed by hand: the AI looks through all photo captions and names the ones that fit. None fit = no photos, just icons.
- Colors: the logo's own colors first, then the colors they typed, then the trade's guide.
- Trade guides (`src/guides.js`): design order, color sets and a note for the AI, written once per trade. The file says which trades were researched.
- No repeats: the Ledger's `looks` table remembers design, lettering and color per trade, nothing about the business.
- The map (`src/near.js`, `assets/cities.json`: GeoNames, CC BY 4.0) shows real towns at their real distance. The text asks "Are you near ...?" and never says the business serves them. 
- The AI may use only facts the owner gave. Claims are checked, rewritten once, then swapped for a safe line.
- Previews: noindex, private key, forms off, 14 days, then a "bring it back" page. Everything is erased at 30 days.
- Before a paid customer's 30 days are up, copy their files from `leads/` to `customers/<site slug>/`. This step is manual today.

## Adding a customer, the monthly plan alone, and extras later

`/new` is our own page for adding someone we talked to, because the website has no form. It asks for a password (`OFFICE_PASSWORD`, or `TEST_PASSWORD` on the test version), keeps the browser signed in for 30 days and closes for 15 minutes after ten wrong tries. Nothing links to it. Saving opens the same private request page every other request gets; the customer hears nothing. Once live it answers only at `https://office.clickcreategrow.com/new`, and needs its own secret `OFFICE_PASSWORD`.

"Only the monthly plan" (`r.run`) is for someone whose own site is fine: $200 today and every month, no $600, no 7 days, no free month, no buyout line, because the site was theirs already. Stripe makes the subscription at the checkout (`mode: subscription`). The form after paying asks who has the site and the address. The order page then says how to take it over; `put.mjs site` and the web address steps are the same as for a site we built. They can ask for changes from the day they pay. The request page can switch between the two until there is a home page or a payment.

`/p/<slug>/add` is where a customer who already bought adds something one-time. The link is on their own pages and on our order page. Each one is its own Stripe payment by the same Stripe customer, kept in `r.extras`, with its own two emails and its own few questions. Monthly extras can't be added there yet: they would have to join the running subscription.

## Prices and paying

"Get this website" opens `/p/<slug>/buy`: $600 once for the whole site (every page, no page picker), extras, and $200 a month that starts the day the site is live. They tick a box that says yes to the monthly charge; without it the Worker opens no checkout. "Go to checkout" makes one Stripe checkout for the one-time part only and saves the card or bank account for later. The Worker works the total out itself, refuses to send anyone to Stripe if Stripe's total differs, and closes the old checkout when they come back and change something. After paying it asks Stripe whether the money arrived and what was on the bill, saves that as the order, emails the customer what they bought and what happens next, emails us "New sale: ..." (or "Check this order: ..." when the two differ), and never deletes that preview. Bank payments take days: we get "Bank payment on its way" first and "New sale" only when the money is there. `/test/email?p=<slug>` sends the whole set of emails for one sample preview to our own inbox, at most every ten minutes. Every email lives in `src/email.js`: one frame with our logo, any mix of things bought, and a booking link once `BOOK_URL` is set.

**The monthly plan** (`startPlan` in `src/stripe.js`, `goLive` in `src/index.js`) starts by itself when two things are true: their own address opens, and we pressed OK on the site. The "Your website is live" email goes out first, with the date and the amount. Then Stripe gets a subscription on the saved card, with its first bill an hour later (or a month later when the first month is free), so Stripe's own retries and failed-card emails apply. It looks first whether they already have one. Four tries, then "Needs you". Between paying and going live there is no subscription in Stripe, and that is normal.

**The promises.** Homepage: 2 business days from the request. Full site: 7 days from the payment. Small changes: 3 business days. On the order page "We are waiting on them" stops the 7 days; they run again when we press the button or the customer sends the form. Past the 7 days the first month is free by itself, and the order page can switch that on or off until the site is live.

**Another price for one customer**: on their request page (`/approve?a=...`), under "What they pay". It replaces the $600, closes any checkout that is open with the old price, and shows the payment link to send. The link works even before there is a homepage.

**Not possible yet**: buying an extra after the first purchase, and someone who only wants the $200 a month with nothing to pay today.

**Change a price**
1. Change the number in `src/prices.js` and in the list on the pricing page (`SV` in `index.html`).
2. Run `node test/prices.mjs`. It names anything that does not match. `/test/prices` on the test Worker compares the live site and Stripe too.
3. Push. Stripe gets the new price by itself at the next checkout. People already paying keep their old price.

**Sell something new**: add it to `ITEMS` in `src/prices.js`. `off` shows it without charging for it. Business cards stay `off` until the Florida sales tax registration is done.

After paying, the same address shows a short form (`src/setup.js`, `/setup`) with questions only for what they bought, filled in with what we know. It saves while they type, nothing is required, and the order email's one button opens it again. Files go to `customers/<slug>/` in R2; the logo and photos from the first form are copied there too, because `leads/` empties itself after 30 days. Nothing they already told us is asked again: `start` fills an answer in, `skip` leaves the question out. When Google is on, its hours and phone should go in through `start` too. There is no extra email to us: the "New sale" email links to `/order?a=...` (`src/order.js`), our private page with the newest answers, files and the due date (7 days after the money arrived, plus any time the clock was stopped).

**Emails** (`src/email.js`). Customers: the preview, one reminder 24 hours before it comes down (never after buying or unsubscribing), one email per purchase, and "Your website is live" (only sent if a website was paid for; nothing triggers it yet). Us: new preview, new sale. The reminder is advertising by law, so outside test mode it is not sent until `MAIL_ADDRESS` is filled in. Changes people type on the preview are saved, not emailed, and show up in their form and on the order page.

**Turn on the checkout**: Cloudflare > Workers & Pages > clickcreategrow-previews > Settings > Variables and Secrets > Add, type Secret, two times: `STRIPE_KEY` (the secret key) and `STRIPE_PUBLIC_KEY` (the publishable key). With both, the payment form opens on our own page. With only the first, Stripe's page opens. The test copy only accepts a sandbox key and the live copy only a live one. A restricted key needs write access to Checkout Sessions, Products, Prices, Customers, Subscriptions and Payment Method Domains (that one is for Apple Pay and Google Pay on our page), and read access to PaymentIntents and PaymentMethods. Without a key nobody can pay, and what they want reaches us by email.

## Settings (`wrangler.toml`)

`MONTHLY_CAP_USD`, `APPROVE_FIRST` (0 = fully automatic), `SITES_WAIT` (1 = every finished full site waits for our OK; the customer only ever sees the version we said yes to), `PER_DAY`, `PER_VISITOR_DAY`, `KEEP_DAYS`, `DELETE_DAYS`, `GOOGLE_SEARCHES_DAY`, `GOOGLE_VIEWS_DAY`, `GOOGLE_PHOTOS_DAY`, `GOOGLE_CUSTOMER_PHOTOS`.

## Tests

```
npm test                    # unit tests
npm run dev                 # local copy on port 8787, sample answers, no real AI, Google or email
node test/layout.mjs        # every design, 320 to 3840 px (needs npm run dev)
node test/fake-google.mjs & node test/flow.mjs   # full flow, starts its own local copies
node demo/build.mjs /tmp/demo                    # clickable samples as plain files
```

Not covered by tests: the real Claude, Google, Turnstile, R2 and email services.

## The full site after payment

Starts when the order is paid and the form after paying is finished. `src/changes.js` turns what the customer typed into a plan made only of things the code can do, carries it out, and keeps score; `src/site.js` writes the inner pages; the finished site opens at `/p/<slug>/site/`. The order page lists every request as Done, Partly done, Not done or Ask them, and anything but Done holds back the "ready" email and writes to us. In the test version `/buy` has a "Pretend I paid" button (`/test-paid`), off as soon as `TEST` is not `"1"` or the Stripe key is a live one. Delete it before launch. The same form asks for social pages (`src/social.js`, icons at the bottom of every page), how the business started (the about section) and, right after paying, anything a typed change still needs from them (`askNeeds`).

Forms on a finished site (`src/messages.js`): every form posts to `/site/message`. The message is saved first (90 days), then emailed to the address on the form after paying (`mail_to`), and tried again until it goes out. In test mode, and before our OK, it comes to our inbox. A hidden field stops robots, 5 messages per visitor in 10 minutes, 3 or more links is held as junk. The order page shows the count and anything that did not reach the owner.

## Sites built by hand (since 2027-01-02)

`AI_BUILDS = "0"` in `wrangler.toml` switches off every AI part: previews, full sites, changes and the questions after paying. `getAi` refuses to answer, so nothing can cost credit. The code stays and its tests run with `"1"`. To bring it back, set `"1"` and deploy.

How it goes:
1. A request comes in. We get "New request" with a link to the request page (`/approve?a=...`): who it is, what they told us, their logo and photos, and the promise (2 business days).
2. Jordan pastes that link in the project chat. Claude reads the page, builds the homepage as plain files in a folder **outside this repository (it is public)** and sends it: `node put.mjs home FOLDER "LINK"`. Use the full link of the page, with `a=`.
3. We get "Ready for you to check". Jordan looks and presses "Looks good, send it to them". The customer gets the email with their private link and a button to pay. Their 14 days start then.
4. They pay (the 7 days start) and finish the form. We get "Ready to build" with the order page and the date. Same again: `node put.mjs site FOLDER "LINK OF THE ORDER PAGE"`, look, press the button.
5. A later small change: "Change asked" arrives, change the files, `put.mjs site` again, and press "It is done, tell them" on the order page.

Nobody sees an upload before the button is pressed, and visitors keep the version from before. Files live in R2 at `customers/<slug>/hand/<home|site>/<version>/`; only the newest and the shown version are kept. To get a site back on your computer, download it page by page from the link.

Rules for the files (`put.mjs --check` looks for most of them): `index.html`, other pages as `services/index.html`, small letters in names, addresses relative to the page (never starting with `/`), all pictures, fonts and scripts inside the folder, `position: sticky` and never `fixed` for the header, one `h1`, title, description, viewport and language on every page. Forms: `<form data-message>` with the fields `name` and `phone` or `email`; anything else you add arrives under the words of its label. The address, the trap for robots, the thank-you line and the counting for the monthly report are added by the Worker. On the free homepage, links to pages that do not exist yet and forms say that they work once the site is live.

## After the site is theirs

- **Own address** (`src/domain.js`, `ownAddress` in `src/index.js`). On the order page, "Use this address" ties a domain to a site (table `homes` in the Ledger). The domain itself is added in the dashboard: Worker > Settings > Domains & Routes > Add > Custom Domain, once without and once with www. **Never put a customer domain or any `custom_domain = true` route in `wrangler.toml`**: wrangler sends that list with `replace_state=true`, which drops every custom domain that is not on it, so every customer site would go down. With none in the file it leaves them alone (read in wrangler's own code, 2027-01-02). We look every half hour whether it opens; when it does and we said yes to the site, the "live" email goes out once. On the test version a request with the header `x-test-host: theirdomain.com` is treated as a visit to that domain.
- **Email at their address** (`src/mailbox.js`). The form asks for the part before the @ and leaves it empty when they already have an address. The order page looks up who handles the domain's email today, warns when somebody does (turning Email Routing on deletes it), and lists the steps. Cloudflare only forwards to an inbox after its owner pressed the link in Cloudflare's email, so the "live" email tells them to look for it. Free, at most 200 inboxes per Cloudflare account. Forwarding only: answers leave from the inbox they already use. Not tried with a real domain.
- **Small changes** (`src/ask.js`, page `/changes`, linked in the live, update and report emails). Each one runs through the ready-made tools first and the builder second (`fixFull`), then waits for our OK. At most 5 waiting and 20 in 30 days.
- **Monthly report** (`src/report.js`, `monthly`). Counted by the Worker itself on the customer's own address only, no cookies, no addresses kept. Goes out on the first of the month, 9 or 10 AM in Florida; a site up for less than a week waits for the next one, and it stops when the plan ends.

## Not built

Buying a domain for a customer and adding it to Cloudflare (a person does both, the order page lists the steps), tax on cards and merch.

## Changes customers ask for
`src/changes.js` has ready-made tools for the common ones (words, colors, prices, layouts, video, booking page, order form). Whatever it has no tool for goes to `src/maker.js`: the AI
writes that piece for that one site, our code checks it, `src/browse.js` opens it on a phone and a computer in Cloudflare's browser and presses the buttons, and a second AI call looks at the
pictures. What fails goes back, up to 4 rounds or `MAKE_CAP_USD` (1.5 dollars when not set). A piece that never passes stays off the site and shows as Not done on the order page.
Tests: `node test/maker.mjs` (real browser, no AI). `/test/browser` on the test version shows whether Cloudflare's browser works.
