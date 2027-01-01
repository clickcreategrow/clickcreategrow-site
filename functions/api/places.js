// GET /api/places?q=<typed name>&s=<random id per search session> : business name search for the form.
// Answers { ok, places: [{ placeId, name, where, trade }] }. 503 until the Google key exists.
export async function onRequestGet({ request, env }) {
  if (!env.PREVIEWS) return json({ ok: false, error: 'not_configured' }, 503);
  const from = new URL(request.url).searchParams, to = new URL('https://previews/places');
  to.searchParams.set('q', (from.get('q') || '').slice(0, 120));
  to.searchParams.set('s', (from.get('s') || '').slice(0, 64));
  try {
    const r = await env.PREVIEWS.fetch(to, { headers: { 'x-visitor-ip': request.headers.get('cf-connecting-ip') || '' } });
    return json(await r.json(), r.status);
  } catch {
    return json({ ok: false, error: 'search_failed' }, 502);
  }
}
export const onRequest = () => json({ ok: false, error: 'method_not_allowed' }, 405);
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });
