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
    const wants = (d.addons || []).map(x => `  - ${x.title} (${x.price})`).join('\r\n');
    const isReq = d.kind === 'request';
    // Short and readable: only lines that have something in them.
    const line = (label, v) => (v ? `${label}: ${v}` : null);
    const trade = d.tradeOther || d.trade;
    const files = (d.media || []).length;
    const body = (isReq ? [
      `${hdr(d.name)} asked about a service.`,
      '',
      line('Business', d.business),
      wants ? 'Wants:\r\n' + wants : null,
      line('Note', d.note),
      '',
      line('Name', d.name),
      line('Email', d.email),
      '',
      'Reply to this email to answer them.',
    ] : [
      `New free preview request from ${hdr(d.business)}.`,
      '',
      line('Business', d.business),
      line('City', d.city),
      line('What they do', trade),
      line('Their website', d.link),
      line('About them', d.about),
      d.colors && d.colors.choice && d.colors.choice !== 'Pick for me' ? line('Colors', d.colors.choice + (d.colors.text ? ' (' + d.colors.text + ')' : '')) : null,
      d.logo && d.logo.file ? `Logo: attached in storage (${d.logo.file.name})` : null,
      files ? `Photos and videos: ${files}${d.filesUploaded ? ', in storage' : ', upload failed'}` : null,
      wants ? 'Also interested in:\r\n' + wants : null,
      '',
      line('Name', d.name),
      line('Email', d.email),
      '',
      'Reply to this email to reach them.',
    ]).filter(x => x !== null).join('\r\n').replace(/(\r\n){3,}/g, '\r\n\r\n');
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
