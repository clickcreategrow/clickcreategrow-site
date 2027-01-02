// The email at the customer's own address, like contact@marlinplumbing.com. Cloudflare forwards it to the inbox they already use (Email Routing, free).
// A person turns it on, the steps are on the order page. Cloudflare will not forward to an inbox until its owner presses a link, and turning it on
// deletes any email that domain already has, so we look at who handles the domain's email first and say so.
export const cleanBox = v => { const n = String(v || '').trim().toLowerCase().replace(/@.*$/, ''); return /^[a-z0-9]([a-z0-9._-]{0,38}[a-z0-9])?$/.test(n) && !/\.\./.test(n) ? n : ''; };
// { name, host, at, to, loop } or null when they want none. to: the inbox they use now. loop: that inbox is on the same domain, so it would go in circles.
export function boxOf(r, want, to) {
  const name = r.box ? r.box.name : cleanBox(want); if (!name) return null; const host = r.domain?.host || '';
  return { name, host, at: host && `${name}@${host}`, to, on: r.box?.on || 0, moved: !!r.box?.on && r.box.to !== to, loop: !!host && to.toLowerCase().endsWith('@' + host) };
}
// Who handles this domain's email today. none: nobody. ours: Cloudflare's forwarding. other: somebody else, and it must stay that way.
export function readMx(j) {
  if (![0, 3].includes(j?.Status)) return { kind: 'unknown' };
  const l = (j.Answer || []).filter(a => a.type === 15).map(a => String(a.data).trim().split(/\s+/).pop().toLowerCase().replace(/\.$/, '')).filter(Boolean); // "0 ." means: this domain takes no email
  return !l.length ? { kind: 'none' } : l.every(h => h.endsWith('.mx.cloudflare.net')) ? { kind: 'ours' } : { kind: 'other', who: l.find(h => !h.endsWith('.mx.cloudflare.net')) };
}
export async function lookMx(host, env) {
  try {
    const x = await fetch(`${env.DEV === '1' && env.DNS_URL || 'https://cloudflare-dns.com/dns-query'}?name=${encodeURIComponent(host)}&type=MX`, { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(6000) });
    return x.ok ? readMx(await x.json()) : { kind: 'unknown' };
  } catch { return { kind: 'unknown' }; }
}
