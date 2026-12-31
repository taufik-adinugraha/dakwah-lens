/** The server's log: the mails that it writes there (it has no key to send them), and its faults. */
import fs from "node:fs";

const FILE = process.env.SERVER_LOG ?? "/tmp/server.log";
/** How many of its faults were told already. */
let read = 0;

/** Said by a server without keys, or because of what the walk does on purpose. */
const KNOWN = [
  /YouTube feed unavailable/,
  /OPENAI_API_KEY|ANTHROPIC_API_KEY|GEMINI_API_KEY|RESEND_API_KEY|YOUTUBE_API_KEY/,
  /\[auth\]\[error\] CredentialsSignin|CredentialsSignin/,
];
const FAULT = /error|⨯|unhandled|exception|ECONN|failed|cannot |undefined|invalid/i;

const whole = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, "utf8") : "");
/** A mail as lib/email.ts writes it, between two lines of its own. */
const MAIL = /^\[email\] ─{10,}\n([\s\S]*?)\n\[email\] ─{10,}$/gm;
const masked = (line) => line.replace(/token=[\w.-]+/g, "token=…");

/** Faults the server wrote since the last question; mails are no faults. */
export function newLines() {
  const faults = whole()
    .replace(MAIL, "")
    .split("\n")
    .filter((line) => FAULT.test(line) && !KNOWN.some((k) => k.test(line)));
  const fresh = faults.slice(read);
  read = faults.length;
  return [...new Set(fresh.map((line) => `server: ${masked(line).slice(0, 300)}`))].slice(0, 8);
}

/** The newest mail to that address whose subject fits; waits for it. */
export async function mailTo(address, subject, { timeout = 15_000, not } = {}) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const mails = [...whole().matchAll(MAIL)]
      .map(([, m]) => ({
        to: /To:\s*(.+)/.exec(m)?.[1] ?? "",
        subject: /Subject:\s*(.+)/.exec(m)?.[1] ?? "",
        text: m,
        links: [...m.matchAll(/https?:\/\/[^\s"<>)]+/g)].map(([url]) => url),
      }))
      .filter((m) => m.to.includes(address) && subject.test(m.subject) && m.text !== not?.text);
    if (mails.length) return mails.at(-1);
    await new Promise((done) => setTimeout(done, 150));
  }
  throw new Error(`no mail to ${address.replace(/^.*@/, "…@")} with ${subject}`);
}

export function linkIn(mail, part) {
  const link = mail.links.find((l) => l.includes(part));
  if (!link) throw new Error(`the mail "${mail.subject}" has no link with ${part}`);
  return link.replaceAll("&amp;", "&");
}
