import { buildContactEmail } from './_emailTemplate.js';
import { sendMail, warmUp } from './_mailer.js';

// Vercel serverless function: POST /api/contact sends a message; GET gets the mail connection ready for one
// Required environment variables (set in Vercel → Project → Settings → Environment Variables):
//   EMAIL_USER       Gmail address used to send
//   EMAIL_PASS       Gmail App Password (16 chars, spaces are stripped)
//   RECIPIENT_EMAIL  Where messages are delivered (defaults to EMAIL_USER)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Best-effort rate limit. Serverless instances are short-lived, so this only
// slows down bursts hitting the same warm instance.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;
const hits = new Map();
const warmHits = new Map();

function isRateLimited(ip, hits, max) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= max) return true;
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

function validate({ name, email, subject, message }) {
  const errors = [];
  if (typeof name !== 'string' || name.trim().length < 2) errors.push('Name must be at least 2 characters long.');
  if (typeof email !== 'string' || !EMAIL_RE.test(email)) errors.push('Valid email is required.');
  if (typeof subject !== 'string' || subject.trim().length < 2) errors.push('Subject must be at least 2 characters.');
  if (typeof message !== 'string' || message.trim().length < 10) errors.push('Message must be at least 10 characters long.');
  return errors;
}

export default async function handler(req, res) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const user = process.env.EMAIL_USER?.trim();
  const pass = process.env.EMAIL_PASS?.replace(/\s+/g, '');

  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    if (user && pass && !isRateLimited(ip, warmHits, 40)) {
      // If this fails, sending tries again and reports it
      await warmUp({ user, pass }).catch((error) => console.warn('Mail connection not ready:', error.message));
    }
    return res.status(204).end();
  }

  if (isRateLimited(ip, hits, MAX_REQUESTS)) {
    return res.status(429).json({ message: 'Too many requests, please try again later.' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

  // Honeypot field is hidden from people; if it's filled in, it's a bot. Pretend success.
  if (body.website) {
    return res.status(200).json({ message: 'Message sent successfully!' });
  }

  const errors = validate(body);
  if (errors.length) {
    return res.status(400).json({ message: errors[0], errors });
  }

  if (!user || !pass) {
    console.error('EMAIL_USER / EMAIL_PASS environment variables are not set');
    return res.status(500).json({ message: 'Email service is not configured.' });
  }

  const { name, email, subject, message } = body;

  // The answer comes in two lines: "accepted" once Gmail takes the message, then "sent" or "failed" when it is done
  // with it, which can be many seconds later. The visitor does not have to wait for the second one.
  const began = Date.now();
  let accepted = false;
  const tell = (state) => res.write(`${JSON.stringify({ state, ms: Date.now() - began })}\n`);

  try {
    const { html, text } = buildContactEmail({ name, email, subject, message });
    await sendMail({ user, pass }, {
      // The inbox then shows who wrote, not the same name every time
      from: { name: `${name.trim().slice(0, 60)} via portfolio`, address: user },
      to: process.env.RECIPIENT_EMAIL || user,
      replyTo: { name: name.trim(), address: email.trim() },
      subject: `New message: ${subject.trim()}`,
      text,
      html,
    }, () => {
      accepted = true;
      res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' });
      tell('accepted');
    });
    tell('sent');
    return res.end();
  } catch (error) {
    console.error('Send email error:', error);
    if (accepted) {
      tell('failed');
      return res.end();
    }
    return res.status(500).json({ message: 'Failed to send email. Please try again later.' });
  }
}
