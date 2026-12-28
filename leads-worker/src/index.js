// clickcreategrow-leads: emails each website preview request to the business inbox.
// Called only by the Pages site through a service binding (no public route needed).
import { EmailMessage } from 'cloudflare:email';

const hdr = v => String(v ?? '').replace(/[\r\n]+/g, ' ').trim();
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const enc = s => /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`;

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    const d = await request.json();
    const body = [
      'New website preview request',
      '',
      `Business: ${d.business}`,
      `City: ${d.city}`,
      `Google or website link: ${d.link || '-'}`,
      `Type of business: ${d.trade}`,
      `Pages: ${(d.pages || []).join(', ')}`,
      `Logo: ${d.logo}`,
      `About: ${d.about || '-'}`,
      '',
      `Name: ${d.name}`,
      `Email: ${d.email}`,
      `Mobile: ${d.phone}`,
      `OK to text: ${d.sms ? 'yes' : 'no'}`,
      '',
      `Sent from: ${d.page}`,
      `Time: ${new Date().toISOString()}`,
    ].join('\r\n');
    const from = env.FROM || 'leads@clickcreategrow.com';
    const raw = [
      `From: ClickCreateGrow Website <${from}>`,
      `To: ${env.TO}`,
      `Reply-To: ${hdr(d.email)}`,
      `Subject: ${enc('Preview request: ' + hdr(d.business) + ' (' + hdr(d.city) + ')')}`,
      `Message-ID: <${crypto.randomUUID()}@clickcreategrow.com>`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=utf-8',
      'Content-Transfer-Encoding: base64',
      '',
      b64(body).replace(/.{76}/g, '$&\r\n'),
    ].join('\r\n');
    try {
      await env.EMAIL.send(new EmailMessage(from, env.TO, raw));
      return Response.json({ ok: true });
    } catch (e) {
      return Response.json({ ok: false, error: String(e && e.message || e) }, { status: 502 });
    }
  },
};
