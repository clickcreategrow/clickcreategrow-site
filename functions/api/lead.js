// POST /api/lead : website preview requests.
// Pages Functions can't send email themselves, so this hands the request to the
// "clickcreategrow-leads" Worker (see /leads-worker) through a service binding named LEADS.
// Until that binding exists it answers 503, and the page shows the visitor a
// one-tap "email my details" fallback instead of a fake success message.
const clean = (v, max = 500) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

export async function onRequestPost({ request, env }) {
  let d;
  try { d = await request.json(); } catch { return json({ ok: false, error: 'bad_json' }, 400); }
  const lead = {
    business: clean(d.business, 120), city: clean(d.city, 120), link: clean(d.link, 300),
    trade: clean(d.trade, 80), about: clean(d.about, 1500).replace(/ {2,}/g, ' '),
    pages: Array.isArray(d.pages) ? d.pages.slice(0, 12).map(p => clean(p, 40)) : [],
    logo: clean(d.logo, 60), name: clean(d.name, 120), email: clean(d.email, 200),
    phone: clean(d.phone, 40), sms: d.sms === true, page: clean(d.page, 300),
  };
  if (!lead.business || !lead.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email) || lead.phone.replace(/\D/g, '').length < 10)
    return json({ ok: false, error: 'missing_fields' }, 400);
  if (!env.LEADS) return json({ ok: false, error: 'not_configured' }, 503);
  try {
    const r = await env.LEADS.fetch('https://leads/send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(lead) });
    return json(await r.json().catch(() => ({ ok: false })), r.ok ? 200 : 502);
  } catch {
    return json({ ok: false, error: 'send_failed' }, 502);
  }
}

export const onRequest = () => json({ ok: false, error: 'method_not_allowed' }, 405);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
