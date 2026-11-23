/** Simple Neko-branded notice email (adoption and verification updates). */
export function noticeEmailTemplate(params: {
  recipientName: string;
  subject: string;
  heading: string;
  lines: string[];
}) {
  const escape = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const text = [`Hi ${params.recipientName},`, '', ...params.lines, '', '— Neko Animal Shelter, Tanza, Cavite'].join('\n');

  const html = `
  <div style="font-family:Arial,sans-serif;background:#fffbf4;padding:24px;color:#2a2420">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #eadfcc;border-radius:12px;padding:28px">
      <p style="margin:0 0 4px;color:#c4501a;font-weight:bold">neko</p>
      <h1 style="font-size:22px;margin:8px 0 16px">${escape(params.heading)}</h1>
      <p style="margin:0 0 12px">Hi ${escape(params.recipientName)},</p>
      ${params.lines.map(l => `<p style="margin:0 0 12px;line-height:1.5">${escape(l)}</p>`).join('')}
      <p style="margin:24px 0 0;color:#6b5e54;font-size:13px">Neko Animal Shelter · Bagtas, Tanza, Cavite</p>
    </div>
  </div>`;

  return {subject: params.subject, text, html};
}
