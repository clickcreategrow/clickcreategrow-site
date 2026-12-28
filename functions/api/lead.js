// POST /api/lead : website preview requests.
// Pages Functions can't send email themselves, so this hands the request to the
// "clickcreategrow-leads" Worker (see /leads-worker) through a service binding named LEADS.
// Until that binding exists it answers 503, and the page shows the visitor a
// one-tap "email my details" fallback instead of a fake success message.
// The full answer set is kept as structured JSON so the preview automation can read it later.
export async function onRequestPost({ request, env }) {
  const raw = await request.text();
  if (raw.length > 64 * 1024) return json({ ok: false, error: 'too_large' }, 413);
  let d;
  try { d = JSON.parse(raw); } catch { return json({ ok: false, error: 'bad_json' }, 400); }
  const str = (v, max = 500) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
  const ok = str(d.business) && str(d.trade) && str(d.name) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(d.email)) && str(d.phone).replace(/\D/g, '').length >= 10;
  if (!ok) return json({ ok: false, error: 'missing_fields' }, 400);
  if (!env.LEADS) return json({ ok: false, error: 'not_configured' }, 503);
  try {
    const r = await env.LEADS.fetch('https://leads/send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: raw });
    return json(await r.json().catch(() => ({ ok: false })), r.ok ? 200 : 502);
  } catch {
    return json({ ok: false, error: 'send_failed' }, 502);
  }
}
export const onRequest = () => json({ ok: false, error: 'method_not_allowed' }, 405);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
