// clickcreategrow-leads: emails each website preview request to the business inbox.
// Called only by the Pages site through a service binding (no public route needed).
import { EmailMessage } from 'cloudflare:email';

const hdr = v => String(v ?? '').replace(/[\r\n]+/g, ' ').trim();
const b64 = s => { let o = ''; for (const c of new TextEncoder().encode(s)) o += String.fromCharCode(c); return btoa(o); };
const enc = s => /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`;

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    const d = await request.json();
    const list = (a, f) => (a || []).map(f).join('\r\n') || '  -';
    const wants = (d.addons || []).map(x => `  ${x.title} (${x.price})`).join('\r\n');
    const isReq = d.kind === 'request';
    const body = isReq ? [
      'New service request (from the pricing page)',
      '',
      `Business: ${d.business}`,
      'They want:', wants || '  -',
      `Note: ${d.note || '-'}`,
      '',
      `Name: ${d.name}`,
      `Email: ${d.email}`,
      '',
      `Request id: ${d.id}`,
      `Sent from: ${d.page}`,
      `Time: ${new Date().toISOString()}`,
      '',
      'Full answers:',
      JSON.stringify(d, null, 2),
    ].join('\r\n') : [
      'New website preview request',
      '',
      `Business: ${d.business}`,
      `City: ${d.city || '-'}`,
      `Google or website link: ${d.link || '-'}`,
      `Type of business: ${d.trade}${d.tradeOther ? ' (' + d.tradeOther + ')' : ''}`,
      `About them: ${d.about || '-'}`,
      `Picked on Google Maps: ${d.placeId ? 'yes (' + d.placeId + ')' : 'no'}`,
      `Colors: ${d.colors?.choice || '-'}${d.colors?.text ? ' (' + d.colors.text + ')' : ''}`,
      'Websites they like:', list(d.inspo, x => `  ${x.site}${x.like ? ' - ' + x.like : ''}`),
      `Photos and videos (${(d.media || []).length}, ${d.filesUploaded ? 'uploaded' : 'NOT uploaded'}):`, list(d.media, m => `  ${m.name} -> ${m.section}${m.note ? ' (' + m.note + ')' : ''}${m.key ? ' [' + m.key + ']' : ''}`),
      `Pages: ${(d.pages || []).join(', ')}`,
      `Also wants (from pricing page): ${wants ? '\r\n' + wants : '-'}`,
      `Logo: ${d.logo?.choice || '-'}${d.logo?.file ? ' (' + d.logo.file.name + (d.logo.file.key ? ' [' + d.logo.file.key + ']' : '') + ')' : ''}`,
      '',
      `Name: ${d.name}`,
      `Email: ${d.email}`,
      `Has permission for media: ${d.mediaPermission ? 'yes' : 'no'}`,
      '',
      `Request id: ${d.id}`,
      `Sent from: ${d.page}`,
      `Time: ${new Date().toISOString()}`,
      '',
      'Full answers (for the automation):',
      JSON.stringify(d, null, 2),
    ].join('\r\n');
    const from = env.FROM || 'leads@clickcreategrow.com';
    const to = env.TO || 'clickcreategrow@gmail.com';
    const raw = [
      `From: ClickCreateGrow Website <${from}>`,
      `To: ${to}`,
      `Reply-To: ${hdr(d.email)}`,
      `Subject: ${enc(isReq ? 'Service request: ' + hdr(d.business) : 'Preview request: ' + hdr(d.business) + ' (' + hdr(d.city) + ')')}`,
      `Message-ID: <${crypto.randomUUID()}@clickcreategrow.com>`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=utf-8',
      'Content-Transfer-Encoding: base64',
      '',
      b64(body).replace(/.{76}/g, '$&\r\n'),
    ].join('\r\n');
    try {
      await env.EMAIL.send(new EmailMessage(from, to, raw));
      return Response.json({ ok: true });
    } catch (e) {
      return Response.json({ ok: false, error: String(e && e.message || e) }, { status: 502 });
    }
  },
};
