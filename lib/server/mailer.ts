import "server-only";
import nodemailer from "nodemailer";
import { formatDeliverAt } from "./validate";

// Plain, personal emails land in the inbox far more often than designed newsletter-style ones,
// so these use simple paragraphs: no coloured boxes, no big buttons, no capital-letter banners.
const FROM_NAME = "Dear Future Me";
const SIGN_OFF = "The Dear Future Me stall team";

function transport() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("Server is missing GMAIL_USER or GMAIL_APP_PASSWORD. Add them to .env.local.");
  return {
    from: `"${FROM_NAME}" <${user}>`,
    replyTo: user,
    sender: user,
    mailer: nodemailer.createTransport({ service: "gmail", auth: { user, pass } }),
  };
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Simple HTML that looks like a normal email someone typed. */
function simple(paragraphs: string[]) {
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#222">${paragraphs
    .map((p) => `<p style="margin:0 0 14px">${p}</p>`)
    .join("")}</div>`;
}

function siteUrl() {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

function writtenDate(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** Sent right after someone seals a message or video. Does not include the content: that's the surprise. */
export async function sendConfirmation(to: string, kind: "message" | "video", deliverAt: string) {
  const { mailer, from, replyTo } = transport();
  const when = formatDeliverAt(deliverAt);
  await mailer.sendMail({
    from,
    replyTo,
    to,
    subject: `Your ${kind} to your future self is saved`,
    text: [
      "Hi,",
      `Thanks for visiting our stall. Your ${kind} to your future self is saved, and we'll email it to you on ${when}.`,
      "To make sure it reaches your inbox and not spam, please reply to this email with a quick \"got it\". If this email is in your Spam folder, tap \"Not spam\".",
      `See you in the future,\n${SIGN_OFF}`,
    ].join("\n\n"),
    html: simple([
      "Hi,",
      `Thanks for visiting our stall. Your ${kind} to your future self is saved, and we'll email it to you on <b>${esc(when)}</b>.`,
      "To make sure it reaches your inbox and not spam, please <b>reply to this email</b> with a quick \"got it\". If this email is in your Spam folder, tap <b>Not spam</b>.",
      `See you in the future,<br>${SIGN_OFF}`,
    ]),
  });
}

/** The delivered message. */
export async function sendMessageLetter(to: string, message: string, writtenOn: Date) {
  const { mailer, from, replyTo } = transport();
  const written = writtenDate(writtenOn);
  await mailer.sendMail({
    from,
    replyTo,
    to,
    subject: "A message from your past self",
    text: `Hi,\n\nOn ${written}, you wrote this message to yourself at our stall:\n\n${message}\n\n${SIGN_OFF}`,
    html: simple([
      "Hi,",
      `On ${esc(written)}, you wrote this message to yourself at our stall:`,
      `<span style="display:block;border-left:3px solid #d85a30;padding:4px 0 4px 14px;white-space:pre-wrap;font-family:Georgia,serif;font-size:16px">${esc(message)}</span>`,
      SIGN_OFF,
    ]),
  });
}

/** The delivered video: a private link, because videos are too big to attach. */
export async function sendVideoLetter(to: string, viewToken: string, writtenOn: Date) {
  const { mailer, from, replyTo } = transport();
  const written = writtenDate(writtenOn);
  const link = `${siteUrl()}/v/${viewToken}`;
  await mailer.sendMail({
    from,
    replyTo,
    to,
    subject: "A video from your past self",
    text: `Hi,\n\nOn ${written}, you recorded a video for yourself at our stall. You can watch it here:\n${link}\n\nThe link works for 30 days, then the video is deleted to keep it private.\n\n${SIGN_OFF}`,
    html: simple([
      "Hi,",
      `On ${esc(written)}, you recorded a video for yourself at our stall. You can watch it here:<br><a href="${esc(link)}">${esc(link)}</a>`,
      "The link works for 30 days, then the video is deleted to keep it private.",
      SIGN_OFF,
    ]),
  });
}
