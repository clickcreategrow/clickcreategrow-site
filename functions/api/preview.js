// POST /api/preview : starts an automatic preview and answers { ok, url }.
// Hands the request to the "clickcreategrow-previews" Worker (see /previews-worker) through the
// service binding PREVIEWS. Any answer other than ok means the form keeps its "we'll email you" path.
export async function onRequestPost({ request, env }) {
  if (!env.PREVIEWS) return json({ ok: false, error: 'not_configured' }, 503);
  const raw = await request.text();
  if (raw.length > 64 * 1024) return json({ ok: false, error: 'too_large' }, 413);
  try {
    const r = await env.PREVIEWS.fetch('https://previews/start', { method: 'POST', body: raw, headers: { 'content-type': 'application/json', 'x-visitor-ip': request.headers.get('cf-connecting-ip') || '' } });
    return json(await r.json(), r.status);
  } catch {
    return json({ ok: false, error: 'start_failed' }, 502);
  }
}
export const onRequest = () => json({ ok: false, error: 'method_not_allowed' }, 405);
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });
