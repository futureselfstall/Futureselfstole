import "server-only";
import nodemailer from "nodemailer";
import { formatDeliverAt } from "./validate";

const FROM_NAME = "Dear Future Me";

function transport() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("Server is missing GMAIL_USER or GMAIL_APP_PASSWORD. Add them to .env.local.");
  return {
    from: `"${FROM_NAME}" <${user}>`,
    sender: user,
    mailer: nodemailer.createTransport({ service: "gmail", auth: { user, pass } }),
  };
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function shell(inner: string) {
  return `<div style="background:#f6efe4;padding:32px 16px;font-family:Helvetica,Arial,sans-serif;color:#2b2118">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;padding:32px">
    <p style="margin:0 0 20px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#d85a30">Dear Future Me</p>
    ${inner}
  </div></div>`;
}

function siteUrl() {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Sent right after someone seals a message or video. Does not include the content: that's the surprise. */
export async function sendConfirmation(to: string, kind: "message" | "video", deliverAt: string) {
  const { mailer, from, sender } = transport();
  const date = formatDeliverAt(deliverAt);
  await mailer.sendMail({
    from,
    to,
    subject: `Your ${kind} is sealed. It arrives on ${date}`,
    text: `Your ${kind} to your future self is sealed. It will arrive on ${date}.\n\nSo it doesn't land in spam, add ${sender} to your contacts.\n\n- Dear Future Me`,
    html: shell(`
      <p style="margin:0 0 16px;font-size:16px">Your ${kind} to your future self is <strong>sealed</strong>.</p>
      <p style="margin:0 0 24px;font-family:Georgia,serif;font-size:22px">It arrives on <strong>${esc(date)}</strong></p>
      <p style="margin:0;color:#6b5d4f;font-size:14px">So it doesn't land in spam, add <strong>${esc(sender)}</strong> to your contacts.</p>`),
  });
}

/** The delivered message. */
export async function sendMessageLetter(to: string, message: string, writtenOn: Date) {
  const { mailer, from } = transport();
  const written = writtenOn.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  await mailer.sendMail({
    from,
    to,
    subject: "A message from your past self",
    text: `On ${written}, you wrote this to the person reading it now: you.\n\n----------\n\n${message}\n\n----------\n\n- Dear Future Me`,
    html: shell(`
      <p style="margin:0 0 20px;color:#6b5d4f;font-size:14px">On ${esc(written)}, you wrote this to the person reading it now: you.</p>
      <div style="background:#fffdf8;border:1px solid #e8dccb;border-radius:10px;padding:24px;font-family:Georgia,serif;font-size:17px;line-height:1.7;white-space:pre-wrap">${esc(message)}</div>`),
  });
}

/** The delivered video: a private link, because videos are too big to attach. */
export async function sendVideoLetter(to: string, viewToken: string, writtenOn: Date) {
  const { mailer, from } = transport();
  const written = writtenOn.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const link = `${siteUrl()}/v/${viewToken}`;
  await mailer.sendMail({
    from,
    to,
    subject: "A video from your past self",
    text: `On ${written}, you recorded a video for the person watching it now: you.\n\nWatch it here: ${link}\n\nThe link works for 30 days.\n\n- Dear Future Me`,
    html: shell(`
      <p style="margin:0 0 20px;font-size:16px">On ${esc(written)}, you recorded a video for the person watching it now: you.</p>
      <p style="margin:0 0 24px"><a href="${esc(link)}" style="display:inline-block;background:#d85a30;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 26px;border-radius:999px">Watch your video</a></p>
      <p style="margin:0;color:#6b5d4f;font-size:13px">This private link works for 30 days. After that the video is deleted.</p>`),
  });
}
