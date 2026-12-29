// PUT /api/upload?lead=<id>&name=<file name> : stores one photo, video or logo, byte for byte (no compression).
// Uses the private R2 bucket clickcreategrow-media, bound to this Pages project as MEDIA.
// Files under leads/ are deleted automatically after 30 days (bucket lifecycle rule);
// a paying customer's files must be copied to customers/<site slug>/ before then.
const MAX = 100 * 1024 * 1024;
export async function onRequestPut({ request, env }) {
  if (!env.MEDIA) return json({ ok: false, error: 'not_configured' }, 503);
  const u = new URL(request.url);
  const lead = (u.searchParams.get('lead') || '').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 64);
  const name = (u.searchParams.get('name') || 'file').replace(/[^\w.\- ]+/g, '_').slice(0, 120);
  const len = +request.headers.get('content-length') || 0;
  if (!lead) return json({ ok: false, error: 'missing_lead' }, 400);
  if (len > MAX) return json({ ok: false, error: 'too_large' }, 413);
  const key = `leads/${lead}/${Date.now()}-${name}`;
  await env.MEDIA.put(key, request.body, { httpMetadata: { contentType: request.headers.get('content-type') || 'application/octet-stream' } });
  return json({ ok: true, key });
}
export const onRequest = () => json({ ok: false, error: 'method_not_allowed' }, 405);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
