# Change log (archive)

Newest first, UTC dates. What changed for real, not every commit (`git log` has those).
Newer entries: project memory `/channel_private/change-log.md`. When that file nears 4 KB, move its oldest entries here.

Format: `date | part | what changed | why | how to undo`

## 2026-12-30
- Stripe live | support email contact@ and privacy page link added, both were empty (reported) | professional receipts | clear them in Business details
- Stripe live and sandbox | logo, icon, white and #2563EB, were empty or default (reported) | match the site | Settings > Branding
- Stripe sandbox | same payment methods as live, WeChat Pay off; 4 products and one all-in-one test link (reported) | one checkout for everything | archive them; test only
- Stripe | live payouts set to automatic daily, was manual (reported) | money would sit in Stripe | set back to manual
- Stripe | live account submitted, bank linked, payments active; catalog empty (reported) | getting ready to charge | none needed
- Stripe sandbox | $200 a month plan, $30 extra page, customer portal | test checkout | turn the links off
- Lead Worker | version `e7ab0f90`: short two-column email, subject `New preview: ...`. LIVE for the real site | old email was full of code | earlier version in its Deployments tab
- Preview builder (test) | mixed building blocks, logo colors, pages picked per business, 968 trades checked | previews looked alike | revert on PR #2

## 2026-12-29
- Website | stronger $200 plan card (PR #4, `75ead0e`) | clearer offer | revert `75ead0e`
- Website | new site LIVE, replaced coming-soon (PR #3, `fded356`) | launch | commit `7ec0837` is coming-soon
- Preview builder | first test version on its own address, website not connected | try the real AI | delete the Worker

## 2026-12-28
- Uploads | R2 bucket `clickcreategrow-media`, bound as `MEDIA`, `leads/` erased after 30 days | photos and logos | remove the binding
- Lead Worker | created, bound as `LEADS`, tested to the inbox | requests need to reach us | remove the binding; the form then offers an email link

## 2026-12-18
- Website | Claude Code plugins added (PR #1, `7ec0837`) | design and testing tools | revert
- Website | Cloudflare Pages deploys `main`; coming-soon page on clickcreategrow.com and www | first launch | none
- Domain | nameservers moved from Namecheap to Cloudflare; contact@ forwarding on | hosting and email | Namecheap default nameservers
- Google | Search Console verified; its TXT record must stay in DNS | search | none
