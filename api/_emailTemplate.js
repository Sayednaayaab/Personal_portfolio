// Branded HTML email for contact form submissions: a boarding pass, like the ones in the Projects section.
// Files in /api starting with "_" are not deployed as endpoints by Vercel.
// Email clients ignore <style> blocks and modern CSS, so everything is
// table-based with inline styles.

const PORTFOLIO_URL = 'https://sayedmirchoni-portfolio.vercel.app/';
const OWNER_NAME = 'Sayed Mirchoni';

// The website's colours as hex, because email clients don't know hsl() or variables
// (see .dark in src/index.css and src/components/portfolio/project-pass.css)
const c = {
  forest: '#0A1510',
  mist: '#EAF1ED',
  mistMuted: '#A3B8AF',
  signal: '#FF6624',
  signalInk: '#211008',
  signalText: '#AE3C09', // the orange, dark enough to read on paper
  paper: '#F7F4ED',
  ink: '#0E2019',
  inkMuted: '#4A5E56',
  dash: '#93A59D',
};

const FONT = "Archivo, 'Helvetica Neue', Helvetica, Arial, sans-serif";
const TABLE = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';
// Long names, addresses and links must wrap instead of stretching the pass on a phone
const WRAP = 'word-break: break-word; overflow-wrap: anywhere;';

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** For links. A cut-off emoji would make encodeURIComponent throw, so broken characters are replaced first. */
const encode = (value) => encodeURIComponent(Buffer.from(value, 'utf8').toString());

/** One end of the route: who it is from, or who it is for */
function stop(label, name, align) {
  return `<td width="50%" align="${align}" valign="top" style="font-family: ${FONT}; ${WRAP} ${align === 'left' ? 'padding-right' : 'padding-left'}: 10px;">
                          <div style="font-size: 13px; line-height: 1.5; color: ${c.inkMuted};">${label}</div>
                          <div style="font-size: 20px; line-height: 1.25; font-weight: 800; color: ${c.ink};">${name}</div>
                        </td>`;
}

/** Half of a punched hole at the tear line, in the colour of the page behind the pass */
function notch(side) {
  const radius = side === 'left' ? '0 10px 10px 0' : '10px 0 0 10px';
  return `<td width="10" height="20" bgcolor="${c.forest}" style="width: 10px; height: 20px; font-size: 0; line-height: 0; background-color: ${c.forest}; border-radius: ${radius};">&nbsp;</td>`;
}

export function buildContactEmail({ name, email, subject, message }) {
  const safeName = escapeHtml(name.trim());
  const safeEmail = escapeHtml(email.trim());
  const safeSubject = escapeHtml(subject.trim());
  const safeMessage = escapeHtml(message.trim()).replace(/\r?\n/g, '<br>');

  const sentAt = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  // The reply starts with a greeting and quotes the message, kept short because long links get cut off
  const letters = Array.from(message.trim());
  let keep = Math.min(letters.length, 500);
  // Hindi and emoji take up far more room in a link than English
  while (encode(letters.slice(0, keep).join('')).length > 1200) keep -= 20;
  const quote = letters.slice(0, keep).join('') + (keep < letters.length ? '...' : '');
  const replyBody = `Hi ${name.trim().split(/\s+/)[0]},\n\n\n\n${name.trim()} wrote:\n${quote.replace(/^/gm, '> ')}`;
  const replyHref = `mailto:${encode(email.trim())}?subject=${encode(`Re: ${subject.trim()}`)}&amp;body=${encode(replyBody.replace(/\r?\n/g, '\r\n'))}`;
  const preheader = `${name.trim()}: ${message.trim().slice(0, 90)}`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>New portfolio message</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${c.forest};">
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; color: ${c.forest};">${escapeHtml(preheader)}</div>

  <table ${TABLE} width="100%" bgcolor="${c.forest}" style="background-color: ${c.forest};">
    <tr>
      <td align="center" style="padding: 32px 14px 40px 14px;">

        <table ${TABLE} width="100%" style="max-width: 600px;">

          <!-- Whose site it is -->
          <tr>
            <td style="padding: 0 4px 20px 4px;">
              <table ${TABLE}>
                <tr>
                  <td width="40" style="width: 40px;"><img src="${PORTFOLIO_URL}icon-192.png" width="40" height="40" alt="" style="display: block; width: 40px; height: 40px; border: 0; border-radius: 9px;"></td>
                  <td style="padding-left: 12px; font-family: ${FONT}; font-size: 18px; font-weight: 800; color: ${c.mist};">${OWNER_NAME}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- The runway from the home page. Until pictures are allowed, this is an orange band with its text. -->
          <tr>
            <td bgcolor="${c.signal}" style="background-color: ${c.signal}; border-radius: 16px 16px 0 0; border-bottom: 6px solid ${c.signal}; font-family: ${FONT}; font-size: 22px; line-height: 2; font-weight: 800; color: ${c.signalInk}; text-align: center;">
              <img src="${PORTFOLIO_URL}email/runway.jpg" width="600" alt="New message" style="display: block; width: 100%; height: auto; border: 0; border-radius: 16px 16px 0 0;">
            </td>
          </tr>

          <tr>
            <td bgcolor="${c.paper}" style="background-color: ${c.paper}; padding: 26px 26px 26px 26px;">
              <div style="font-family: ${FONT}; font-size: 15px; line-height: 1.5; color: ${c.inkMuted};">New message from your portfolio</div>
              <h1 style="margin: 4px 0 24px 0; font-family: ${FONT}; font-size: 30px; line-height: 1.15; font-weight: 800; color: ${c.ink}; ${WRAP}">${safeSubject}</h1>

              <!-- The route: from the sender to you -->
              <table ${TABLE} width="100%" style="table-layout: fixed;">
                <tr>
                        ${stop('From', safeName, 'left')}
                        ${stop('To', OWNER_NAME, 'right')}
                </tr>
              </table>
              <img src="${PORTFOLIO_URL}email/route.gif" width="548" alt="" style="display: block; width: 100%; height: auto; margin-top: 8px; border: 0;">

              <!-- Message -->
              <div style="padding-top: 24px; font-family: ${FONT}; font-size: 16px; line-height: 1.65; color: ${c.ink}; ${WRAP}">${safeMessage}</div>
            </td>
          </tr>

          <!-- Where the stub tears off -->
          <tr>
            <td bgcolor="${c.paper}" style="background-color: ${c.paper};">
              <table ${TABLE} width="100%">
                <tr>
                  ${notch('left')}
                  <td valign="middle" style="font-size: 0; line-height: 0; padding: 0 8px;"><div style="height: 0; border-top: 2px dashed ${c.dash};">&nbsp;</div></td>
                  ${notch('right')}
                </tr>
              </table>
            </td>
          </tr>

          <!-- Stub -->
          <tr>
            <td bgcolor="${c.paper}" style="background-color: ${c.paper}; border-radius: 0 0 16px 16px; padding: 18px 26px 28px 26px; font-family: ${FONT}; ${WRAP}">
              <!-- Next to each other where there is room, below each other on a phone -->
              <div style="display: inline-block; vertical-align: top; min-width: 250px; margin: 0 16px 12px 0;">
                <div style="font-size: 13px; line-height: 1.5; color: ${c.inkMuted};">Email</div>
                <a href="mailto:${safeEmail}" style="font-size: 16px; line-height: 1.5; font-weight: 700; color: ${c.signalText}; text-decoration: none;">${safeEmail}</a>
              </div>
              <div style="display: inline-block; vertical-align: top; margin: 0 0 12px 0;">
                <div style="font-size: 13px; line-height: 1.5; color: ${c.inkMuted};">Sent</div>
                <div style="font-size: 16px; line-height: 1.5; font-weight: 700; color: ${c.ink};">${escapeHtml(sentAt)} IST</div>
              </div>
              <table ${TABLE} style="margin-top: 10px;">
                <tr>
                  <td align="center" bgcolor="${c.ink}" style="border-radius: 26px; background-color: ${c.ink};">
                    <a href="${replyHref}" style="display: inline-block; padding: 15px 28px; font-family: ${FONT}; font-size: 16px; line-height: 1.35; font-weight: 700; color: ${c.paper}; text-decoration: none; border-radius: 26px;">Reply to ${safeName}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 24px 16px 0 16px; font-family: ${FONT}; font-size: 13px; line-height: 1.6; color: ${c.mistMuted};">
              Sent from the contact form on
              <a href="${PORTFOLIO_URL}" style="color: ${c.mist}; text-decoration: underline;">your portfolio</a>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    'New message from your portfolio',
    '',
    `From:    ${name.trim()} <${email.trim()}>`,
    `Subject: ${subject.trim()}`,
    `Sent:    ${sentAt} IST`,
    '',
    message.trim(),
    '',
    '---',
    `Reply directly to this email to respond to ${name.trim()}.`,
    PORTFOLIO_URL,
  ].join('\n');

  return { html, text };
}
