# Runbook: something broke

Internal, for whoever fixes it. Start with the symptom, do the checks in order, stop at the first one that fails.
No keys, passwords or customer details in this file.

Checked against the code on 2026-12-30. Items marked (reported) come from earlier work notes or a dashboard and were not re-checked that day.

**First, always:** what changed last? Read project memory `/channel_private/change-log.md` (dashboard, worker and live changes), then `git log origin/main`. Most breakages are the last change.

**After any fix:** add a line to the change log. If the cause was new, add it to the list here.

## What exists

| Part | State | Where |
|---|---|---|
| Website | LIVE | `main` → Cloudflare Pages `clickcreategrow-site` → clickcreategrow.com, www |
| Preview request form | LIVE (multi-step, ends with name and email) | `index.html`, block `get website preview flow` |
| Service request form (pricing page) | LIVE | `index.html`, posts `kind:'request'` |
| Lead email | LIVE | `/api/lead` → binding `LEADS` → Worker `clickcreategrow-leads` → business Gmail |
| Uploads | LIVE | `/api/upload` → binding `MEDIA` → R2 `clickcreategrow-media` |
| contact@ forwarding | LIVE (reported) | Cloudflare Email Routing → business Gmail |
| Two-step form, phone field, Terms draft | PREVIEW ONLY | branch `claude/project-thread-dp0nkv` |
| Automatic preview builder | TEST ONLY, site not connected | PR #2, branch `claude/project-thread-dx4v44`, Worker `clickcreategrow-previews` |
| Buy page and checkout | TEST ONLY: live Stripe account active, live catalog empty | PR #2, `previews-worker/src/buy.js`, `stripe.js`, `prices.js` |
| Google Maps search and photos | OFF, no key | `/api/places` is only on PR #2 |
| Full-site builder, customer domains, monthly report, change requests by text, text back, lead finder | NOT BUILT or not wired | |

Until the builder is on, every preview request is only an email. Someone must build the preview by hand within 72 hours.

### Traps
- **The lead Worker does not deploy from git.** Its code is pasted into the Cloudflare editor. Deployed 2026-12-30 (version `e7ab0f90`) from branch `claude/project-thread-dp0nkv`, so `leads-worker/src/index.js` on `main` is OLDER than what runs. Never redeploy it from `main` until that branch is merged.
- **Leads are stored nowhere but the inbox.** If the email fails and the visitor leaves, the lead is gone. The live form does show Try again and an email link.
- Pages bindings (`LEADS`, `MEDIA`) are set separately for Preview and Production, and changing one needs a new deploy.
- Everything in this repo is served as a web page unless a function blocks it. `docs/` and `leads-worker/` are blocked; PR #2 brings the block for `previews-worker/`. Any new folder that isn't a page needs one too.
- Cloud sessions can't open clickcreategrow.com, pages.dev or workers.dev with curl. WebFetch could read the live site on 2026-12-30.

## Site is down or shows the wrong thing

1. **Only for one person?** Try another device or network and a hard refresh. Loads there: it is their cache or connection.
2. **Does `clickcreategrow-site.pages.dev` load?**
   - Yes, but the domain doesn't: domain problem, go to 3.
   - No: deploy problem, go to 5.
3. **Domain registration.** Namecheap: clickcreategrow.com active, auto-renew on, payment card valid. Nameservers must be `rachel.ns.cloudflare.com` and `ray.ns.cloudflare.com`.
4. **DNS and HTTPS.** Cloudflare > clickcreategrow.com: zone active. Pages project > Custom domains: the bare domain and www both Active.
5. **Last deploy.** `gh api repos/clickcreategrow/clickcreategrow-site/commits/main/check-runs`: the `Cloudflare Pages` check must be `success`. If it failed, the previous version stays up; read the build log from its link.
6. **Bad change.** Roll back (below), then find the cause.
7. **Cloudflare itself.** cloudflarestatus.com. Nothing to fix on our side; wait.

## No lead email arrived

1. **Is it there under another name?** Search the business Gmail, spam and All Mail included, for `from:leads@clickcreategrow.com`. Subjects: `New preview: ...` or `Service request: ...`; before 2026-12-30, `Preview request: ...`.
2. **What did the visitor see?** The done screen appears only when `/api/lead` answered ok. The failed screen means go to 3.
3. **Send a test** (business "TEST") through the form and read the `/api/lead` response in the browser's Network tab:

   | Answer | Meaning | Fix |
   |---|---|---|
   | 400 `missing_fields` | business, trade, name or a valid email was empty | form code; compare its payload with `functions/api/lead.js` |
   | 400 `bad_json`, 413 `too_large` | broken or over 64 KB payload | form code |
   | 405, 404 | not a POST, or the function was not deployed | check `functions/api/lead.js` is on the live commit |
   | 503 `not_configured` | `LEADS` binding missing | Pages > Settings > Bindings > Production: service `clickcreategrow-leads`; redeploy |
   | 502 `send_failed` | the Worker could not be reached or crashed | Worker still exists? Read its logs |
   | 502 with other text | Cloudflare refused the email; the text says why | go to 4 |
   | 200 | the email was handed over | go to 5 |

4. **Sending.** Worker `clickcreategrow-leads` > Settings: `EMAIL` send binding present, and clickcreategrow@gmail.com still a *verified* destination address in Email Routing.
5. **Accepted but not in Gmail.** Email Routing > activity log, then Gmail filters and storage.
6. **Worker code changed?** Compare the dashboard code with the branch named under Traps. Roll back from its Deployments tab.
7. **Recover the lead.** There is no saved copy. If they uploaded files, R2 `leads/<request id>/` proves the request happened, but holds no contact details.

## Mail to contact@ doesn't arrive

1. Send one from an outside address (not the business Gmail, which can hide its own copy).
2. Email Routing on, and the rule contact@ → business Gmail active.
3. Destination address still verified.
4. MX, SPF and DKIM records from Email Routing still in DNS. A change to email DNS is the usual cause.
5. Replies sent *as* contact@ from ordinary Gmail may be refused: DMARC is `p=reject` (reported).

## Uploads fail

The request still goes through; the email row says `upload failed`. Limits: 100 MB a file, 30 files.

1. `/api/upload` answer: 503 = `MEDIA` binding missing on that environment; 413 = over 100 MB; 400 = form sent no lead id; 500 = R2 error, see the Pages function logs.
2. R2: bucket `clickcreategrow-media` exists, subscription and card fine.
3. **File was there and is gone:** `leads/` is erased after 30 days on purpose. A paying customer's files must be copied by hand to `customers/<site slug>/` before that.

## Preview builder: nothing builds (TEST ONLY)

Setup, settings and form contract: `previews-worker/README.md` on PR #2. Logs: Worker `clickcreategrow-previews` > Logs. Search `build`, `email`, `google`, `image`, `places`.

1. **Is it meant to be on?** With no `PREVIEWS` binding on Pages, `/api/preview` answers 503 and the form shows the 72-hour message. That is normal today.
2. Read the start answer (`/api/preview`, or `/test/start` on the test page):

   | Answer | Meaning |
   |---|---|
   | 503 `not_configured` | `ANTHROPIC_API_KEY` missing; also `TURNSTILE_SECRET` when live, or `TEST_PASSWORD` (8+ characters) in test |
   | 403 `bot_check` | Turnstile failed: `TS_KEY` in `index.html` empty, or wrong site key, secret or hostname |
   | 403 `password` | wrong test password |
   | 429 `too_many` | `PER_VISITOR_DAY` (3) reached for that visitor or email |
   | 429 `busy` | `PER_DAY` (40) reached |
   | 502 `start_failed` | Worker down or crashed: check its last deploy and logs |

3. **It started but went to "within 72 hours".** The owner email "Needs you: preview for ..." gives the reason:
   - *Monthly AI spending cap is reached:* `MONTHLY_CAP_USD` ($4 in test). It sets aside $0.25 per running build, so it stops a little early. Resets on the 1st, UTC.
   - *Did not finish after 4 tries:* the logs show `build <name> <try> <error>`. `401` = key wrong; a credit or billing error = add prepaid credit at platform.claude.com (no auto-reload); `429`/`529` = Claude busy, retry later; `AI stopped: max_tokens`, `bad_json` or `refusal` = the answer was unusable. Check status.claude.com.
   - *The checker flagged this business:* a person decides.
   - Open the link in that email. It can approve a finished page or start the build again.
4. **"Approve this preview"** is not an error: the first `APPROVE_FIRST` (10) wait for a yes. Test mode skips this.
5. **Change not showing on the test page:** the check `Workers Builds: clickcreategrow-previews` on the latest PR #2 commit must be `success`.

## Preview builder: page built but looks wrong (TEST ONLY)

| What is wrong | Look in |
|---|---|
| Colors | logo unreadable (needs `MEDIA` and `IMAGES`), then typed colors, then the trade guide: `looks.js`, `color.js`, `guides.js` |
| Wrong or missing photos | `stock-photos.js` captions, `trades.js`. None fitting = icons, on purpose |
| Same design as another customer | `chooseLook` in `looks.js`, table `looks` in the Ledger |
| Odd or false wording | rules in `spec.js`, filter in `check.js`. A line replaced by a plain one means the claim check worked |
| Wrong pages | rule in `spec.js`, `trades.js`; answers for 968 trades at `/test/trades` |
| Layout breaks at one size | `render.js`, `kits.js`, `designs.js`; run `node test/layout.mjs` |
| Images broken | R2 file gone (30 days), or 5,000 free image sizes used up this month |
| "This preview has expired" | 14 days passed (`KEEP_DAYS`); erased at 30 (`DELETE_DAYS`) |
| No Google info or search | normal without `GOOGLE_PLACES_KEY`; with it, a daily free limit was reached and emailed |

Fix the rule, not the one page, then run `npm test` in `previews-worker/`.

**Customer never got the preview email:** in test mode every email goes to the business inbox. Live, sending to customers needs Workers Paid and the domain onboarded for Email Sending. It tries 5 times, then emails the owner "Email problem: ...". Then ask the customer to check spam.

## A payment didn't go through (TEST ONLY)

Nobody can pay for real yet: the live catalog is empty and the checkout is on the test Worker. How it works, how to change a price and how to turn it on: "Prices and paying" in `previews-worker/README.md` (PR #2). Logs: Worker `clickcreategrow-previews`, search `stripe`.

**Stripe is the truth about money. Our emails and pages are not.** Check which mode you are in first: `test_` in the link means sandbox.

1. **The buy page says it could not open the checkout.** `/want` answered 502 `stripe`; the log line after `stripe` says why:
   - key invalid or missing permission: `STRIPE_KEY`. A restricted key needs Checkout Sessions, Products, Prices and Payment Method Domains (write).
   - `does not match prices.js`: someone edited or reused that price in Stripe.
   - `Stripe wanted X, we showed Y`: a total differs. Stopped on purpose.
   - nothing useful: status.stripe.com.
2. **No payment form, only an email "They want it: ...".** `STRIPE_KEY` is missing or for the wrong mode (the test copy takes only `_test_` keys, the live copy only `_live_`), and the order was not the plain $200 plan. The plain plan falls back to `CHECKOUT_URL`.
3. **Stripe's own page opens instead of our form.** `STRIPE_PUBLIC_KEY` missing or wrong mode. Payment still works.
4. **"Your total changed"** (409 `changed`): they had an old page open. Trying again is enough.
5. **Card refused.** Stripe > Payments > the attempt > decline reason. Usually the customer's bank. "Blocked" means Radar, Stripe's fraud check. A real card fails on a test checkout, and 4242 fails on a live one.
6. **Paid in Stripe, but no "Paid: ..." email.** We ask Stripe when they return to our page, then about 20 and 130 minutes after the checkout opened. The payment is saved before the emails go out. Failed emails are retried after 1, 5 and 25 minutes, then every 2 hours; look for `email` in the logs. If the customer's fails 5 times, we get "Email problem: ..." with the order. A payment through the plain `CHECKOUT_URL` link is never picked up: match `client_reference_id` or the email in Stripe.
7. **"Check this order: ..."** The bill in Stripe and our saved order differ. Compare them in Stripe before building anything.
8. **"Bank payment on its way: ..."** Not an error. Don't build until "Paid" arrives (days). "Needs you: bank payment never arrived" comes after 10 days: look it up in Stripe, contact the customer.
9. **Wrong price shown or charged.** Run `node test/prices.mjs`, then open `/test/prices`, which compares `src/prices.js`, the live site's list (`SV` in `index.html`) and Stripe. People already paying keep their old price, on purpose.
10. **Something can't be added to the order.** `off` in `src/prices.js`. Cards stay off until the Florida sales tax registration is done.
11. **Monthly renewal failed.** Customer > Subscription > latest invoice. The customer can change the card in the customer portal. Stripe's failed-card emails were off in live on 2026-12-30 (reported).
12. **Money not in the bank.** Payouts are automatic, daily (reported). Check Balances > Payouts for a pause, and the account for open tasks.
13. **Refund or cancellation.** Ask Jordan first. Cancelling keeps the site up until the paid month ends.

## Undo a change

| What | How |
|---|---|
| Live website, fastest | Cloudflare > Pages > `clickcreategrow-site` > Deployments > last good production one > Rollback. Then fix `main` too, or the next push brings the problem back |
| Live website, in git | revert the bad commit on a branch, pull request, merge |
| All the way back to coming-soon | commit `7ec0837` |
| Lead Worker | Worker > Deployments > earlier version > Rollback |
| Preview builder | same, or push a revert to its branch |
| Stripe, DNS, bindings | no undo. Write the old value in the change log BEFORE changing it |

Live changes need Jordan's yes. If the live site is down, rolling back is the first thing to ask for.

## Accounts

All on the business Gmail. Jordan signs in and enters keys; sessions never handle them.

| Service | Used for | Cost (reported) |
|---|---|---|
| Namecheap | the domain | about $12 a year |
| Cloudflare | site, DNS, email forwarding, Workers, R2 | free now; Workers Paid $5 a month at launch |
| GitHub | this repo; `main` has no branch protection | free |
| Claude API (platform.claude.com) | writes previews | prepaid $5, about $0.05 to $0.10 a preview |
| Stripe | payments | about $7.50 of each $200, no monthly fee |
| Google Cloud | Maps search and photos | on hold, not set up |

## Before launch: known gaps

- [x] Two-step form failed when "What do you do?" was left empty (`trade` is required by `/api/lead`). Fixed 2026-12-30 on `claude/project-thread-dp0nkv`: blank now sends "Something else". Retest at release.
- [ ] Bring `leads-worker/` on `main` in line with what is deployed.
- [ ] Keep a second copy of each lead, so a failed email can't lose one.
- [ ] No alert when the site or lead email breaks. We find out when someone notices.
- [ ] Terms live; live Stripe keys; failed-card emails on; paid order starts the full-site build (today a person does).
- [ ] Remove `/test/made-up` and `/test/trades`.
