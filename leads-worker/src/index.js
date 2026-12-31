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
    const isReq = d.kind === 'request';
    const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const trade = d.tradeOther ? `${d.tradeOther}` : (d.trade || '');
    const until = new Date(Date.now() + 14 * 864e5).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/New_York' });
    const files = (d.media || []).length;
    const wants = (d.addons || []).map(x => `${x.title} (${x.price})`).join(', ');
    // [label, text, link]: rows with nothing in them are left out
    const rows = (isReq ? [
      ['Business', d.business],
      ['Wants', wants],
      ['Note', d.note],
      ['Name', d.name],
      ['Email', d.email, 'mailto:' + d.email],
    ] : [
      ['Business', d.business],
      ['Found by', d.placeId ? 'picked from Google Maps' : 'typed in (not picked on Google)'],
      ['What they do', trade || 'not given'],
      ['City', d.city || 'not given'],
      ['Logo', d.logo && d.logo.file ? 'attached (' + d.logo.file.name + ')' : 'none'],
      ['Their website', d.link],
      ['About them', d.about],
      ['Sites they like', (d.inspo || []).map(x => x.site).filter(Boolean).join(', ')],
      ['Colors', d.colors && d.colors.choice && d.colors.choice !== 'Pick for me' ? d.colors.choice + (d.colors.text ? ' (' + d.colors.text + ')' : '') : ''],
      ['Photos', files ? files + (d.filesUploaded ? ' in storage' : ', upload failed') : ''],
      ['Also wants', wants],
      ['Name', d.name],
      ['Email', d.email, 'mailto:' + d.email],
      ['Phone', d.phone, d.phone ? 'tel:' + String(d.phone).replace(/[^0-9+]/g, '') : ''],
      ['Preview until', d.previewUrl ? until : ''],
      ['Preview', d.previewUrl || 'not built yet (we build it by hand within 72 hours)', d.previewUrl],
    ]).filter(r => r[1]);
    const title = isReq ? `Service request: ${hdr(d.business)}` : `New preview: ${hdr(d.business)}${d.city ? ' (' + hdr(d.city).split(',')[0] + ')' : ''}`;
    const text = [title, '', ...rows.map(r => `${r[0]}: ${r[1]}`), '', 'Reply to this email to reach them.'].join('\r\n');
    const html = `<!DOCTYPE html><html><body style="margin:0;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1d1d1f">
<h1 style="font-size:22px;line-height:1.25;margin:0 0 20px">${esc(title)}</h1>
<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:15px;line-height:1.4">
${rows.map(r => `<tr><td style="padding:7px 18px 7px 0;color:#6e6e73;vertical-align:top;white-space:nowrap">${esc(r[0])}</td><td style="padding:7px 0;font-weight:600;vertical-align:top">${r[2] ? `<a href="${esc(r[2])}" style="color:#2563EB">${esc(r[1])}</a>` : esc(r[1])}</td></tr>`).join('\n')}
</table>
<p style="font-size:13px;color:#6e6e73;margin:22px 0 0">Reply to this email to reach them.</p>
</body></html>`;
    const from = env.FROM || 'leads@clickcreategrow.com';
    const to = env.TO || 'clickcreategrow@gmail.com';
    const B = 'ccg' + crypto.randomUUID().replace(/-/g, '');
    const part = (type, s) => [`--${B}`, `Content-Type: ${type}; charset=utf-8`, 'Content-Transfer-Encoding: base64', '', b64(s).replace(/.{76}/g, '$&\r\n')].join('\r\n');
    const raw = [
      `From: ClickCreateGrow <${from}>`,
      `To: ${to}`,
      `Reply-To: ${hdr(d.email)}`,
      `Subject: ${enc(title)}`,
      `Message-ID: <${crypto.randomUUID()}@clickcreategrow.com>`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${B}"`,
      '',
      part('text/plain', text),
      part('text/html', html),
      `--${B}--`,
    ].join('\r\n');
    try {
      await env.EMAIL.send(new EmailMessage(from, to, raw));
      return Response.json({ ok: true });
    } catch (e) {
      return Response.json({ ok: false, error: String(e && e.message || e) }, { status: 502 });
    }
  },
};
