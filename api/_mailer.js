// Sends through Gmail over a connection that can be opened ahead of time. Connecting and logging in takes far longer
// than handing over the message, so /api/contact does that while the visitor is still typing.
import { Readable } from 'node:stream';
import SMTPConnection from 'nodemailer/lib/smtp-connection/index.js';
import MailComposer from 'nodemailer/lib/mail-composer/index.js';

// Another mail server can be set for tests
const HOST = process.env.EMAIL_HOST || 'smtp.gmail.com';
const PORT = Number(process.env.EMAIL_PORT || 465);

/** Gmail takes its time to look through a message, but not this long */
const SEND_MS = 40000;

/** A logged-in connection nobody is using right now. It outlives a request for as long as the server instance does. */
let spare = null;

function open({ user, pass }) {
  return new Promise((resolve, reject) => {
    const c = new SMTPConnection({ host: HOST, port: PORT, secure: PORT === 465, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 240000 });
    const lost = (error) => {
      if (spare === c) spare = null;
      reject(error || new Error('The mail server closed the connection'));
    };
    c.on('error', lost);
    c.on('end', () => lost());
    c.connect(() => c.login({ credentials: { user, pass } }, (error) => {
      if (!error) return resolve(c);
      reject(error);
      c.close();
    }));
  });
}

/** Whether the spare connection still answers; the mail server may have hung up in the meantime */
function answers(c) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), 1500);
    c.once('end', () => resolve(false));
    c.reset((error) => {
      clearTimeout(timer);
      resolve(!error);
    });
  });
}

async function take(auth) {
  const c = spare;
  spare = null;
  if (c) {
    if (await answers(c)) return c;
    c.close();
  }
  return open(auth);
}

function giveBack(c) {
  if (spare) c.quit();
  else spare = c;
}

/** Gets a connection ready, unless there is one already */
export async function warmUp(auth) {
  giveBack(await take(auth));
}

/**
 * Sends one message. `onAccepted` is called as soon as the mail server has agreed to the sender and the recipient and
 * takes the message; its final word can follow many seconds later.
 */
export async function sendMail(auth, options, onAccepted = () => {}) {
  const mail = new MailComposer(options).compile();
  const [message, c] = await Promise.all([mail.build(), take(auth)]);
  // Only read once the mail server has asked for the message
  const body = Readable.from((function* () {
    onAccepted();
    yield message;
  })());
  let timer;
  try {
    await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('The mail server did not confirm the message')), SEND_MS);
      c.once('error', reject);
      c.once('end', () => reject(new Error('The mail server closed the connection')));
      c.send(mail.getEnvelope(), body, (error, info) => (error ? reject(error) : resolve(info)));
    });
  } catch (error) {
    c.close();
    throw error;
  } finally {
    clearTimeout(timer);
  }
  giveBack(c);
}
