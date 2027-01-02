// A finished site on the customer's own web address. Their domain is added to this Worker in Cloudflare (Settings > Domains & Routes > Add > Custom Domain),
// and the Ledger remembers which site each address shows. Never list those addresses in wrangler.toml: a deploy would then drop every one that is not in the list.
export const cleanHost = v => { const h = String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#:].*$/, '').replace(/^www\./, '').replace(/\.$/, ''); return h.length <= 120 && /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/.test(h) ? h : ''; };
const ours = (h, env) => [env.ROOT_DOMAIN, 'workers.dev', 'pages.dev', 'localhost'].some(d => h === d || h.endsWith('.' + d));
export const ownable = (h, env) => !!h && !ours(h, env);
// The address this visitor typed when it is a customer's own one, else ''. In the test version a header can stand in for a domain nobody has bought.
export function customerHost(request, u, env) {
  const pretend = (env.DEV === '1' || env.TEST === '1') && request.headers.get('x-test-host'); if (pretend) return pretend.toLowerCase();
  const h = u.hostname.toLowerCase(); return h === 'previews' || !h.includes('.') || ours(h, env) || /^[\d.]+$/.test(h) ? '' : h;
}
export const LOOK = 30 * 60_000, GIVE_UP = 4 * 86400_000; // how often we look whether a new address opens, and for how long
