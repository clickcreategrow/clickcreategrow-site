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
| Stripe | TEST PLAN ONLY: live account active, live catalog empty | Stripe dashboard |
| Google Maps search and photos | OFF, no key | `/api/places` is only on PR #2 |
| Full-site builder, customer domains, monthly report, change requests by text, text back, lead finder | NOT BUILT or not wired | |

Until the builder is on, every preview request is only an email. Someone must build the preview by hand within 72 hours.

### Traps
- **The lead Worker does not deploy from git.** Its code is pasted into the Cloudflare editor. Deployed 2026-12-30 (version `e7ab0f90`) from branch `claude/project-thread-dp0nkv`, so `leads-worker/src/index.js` on `main` is OLDER than what runs. Never redeploy it from `main` until that branch is merged.
- **Leads are stored nowhere but the inbox.** If the email fails and the visitor leaves, the lead is gone. The live form does show Try again and an email link.
- Pages bindings (`LEADS`, `MEDIA`) are set separately for Preview and Production, and changing one needs a new deploy.
- Everything in this repo is served as a web page unless a function blocks it. `docs/` and `leads-worker/` are blocked. `previews-worker/` on PR #2 is not: add `functions/previews-worker/[[path]].js` before merging.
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

## A payment didn't go through

Nobody can pay for real yet: the live catalog is empty. Live and sandbox are separate, so check which one you are in. `buy.stripe.com/test_...` is always sandbox.

1. **Button doesn't open Stripe.** `CHECKOUT_URL` empty (then the button only emails the owner), or that payment link was turned off in Stripe.
2. **Checkout opens, card refused.** Stripe > Payments > the attempt > decline reason. Usually the customer's bank: they call it or use another card. "Blocked" means Stripe's fraud check (Radar).
3. **Real card refused on a test link, or 4242 on a live one.** Wrong mode.
4. **Paid, but nothing happened.** Expected: payments are NOT connected to anything. No webhook, no automatic site. Match `client_reference_id` (the preview's name) or the email by hand.
5. **Extra pages not charged.** Known gap: the plan link charges $200 only. The $30 extra page has its own link.
6. **Monthly renewal failed.** Customer > Subscription > latest invoice. Stripe's retry settings decide what happens next; the customer can change the card in the customer portal.
7. **Money not in the bank.** Payouts were switched to automatic daily on 2026-12-30 (reported). Check Balances > Payouts for a pause and the account for open tasks.
8. **Refund or cancellation.** Ask Jordan first. Cancelling keeps the site up until the paid month ends.
9. status.stripe.com.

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

- [ ] Two-step form: "What do you do?" is optional, but `/api/lead` needs `trade`, so leaving it empty answers 400 and the visitor sees the failed screen (reproduced 2026-12-30 on `claude/project-thread-dp0nkv`).
- [ ] Block `previews-worker/` from being served (see Traps).
- [ ] Bring `leads-worker/` on `main` in line with what is deployed.
- [ ] Keep a second copy of each lead, so a failed email can't lose one.
- [ ] No alert when the site or lead email breaks. We find out when someone notices.
- [ ] Full test payment; Terms live; payment linked to the customer's site.
- [ ] Remove `/test/made-up` and `/test/trades`.
