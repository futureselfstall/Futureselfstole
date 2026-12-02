# Dear Future Me: project checklist

Owner: **futureselfstall@gmail.com** · GitHub **futureselfstall/Futureselfstole** · nothing on Yash's accounts.
✅ = done and tested · 🟡 = built, waits on a step from you · ⬜ = your step

## Tech stack

| Part | Tool | Status |
|---|---|---|
| **Frontend** | Next.js 16 + React 19 + Tailwind CSS 4 | ✅ Built, phone-first, tested |
| **Video recording** | Browser MediaRecorder (phone camera) | ✅ Built, tested with a test camera. 🟡 Real iPhone/Android test after going live |
| **Database** | Supabase Postgres, stall project `jppjsiobavcorpnehnig` | ✅ Created, updated for times, locked to the server only, tested live |
| **Video storage** | Supabase Storage, private `videos` bucket, 15 MB max | ✅ Created and tested |
| **Timer** | Date + time picker, any time up to 1 year ahead | ✅ Built and tested live |
| **Scheduler** | Supabase pg_cron every 5 minutes + Vercel daily backup | ✅ Built, tested by hand. ⬜ Paste `003` SQL to switch on the 5-minute timer |
| **Email sending** | Gmail (futureselfstall@gmail.com) via Nodemailer | ✅ Tested: 4 emails arrived |
| **Hosting** | Vercel (free): https://futureselfstole.vercel.app | ✅ Live, 7 settings added, tested |

## Features

- [x] Message / Video switch at the top
- [x] Step 1: email, with checks
- [x] Step 2a: chat box ("Drop your message…"), one message, editable, 2,000 characters max
- [x] Step 2b: video, 60 seconds max, front or back camera, watch back, record again
- [x] Step 3: calendar (today up to 1 year) **+ time** (exact time, or Morning / Afternoon / Evening / Midnight)
- [x] Time must be at least 10 minutes from now
- [x] "Sealed" screen with the date and time
- [x] Confirmation email right away, with the date and time
- [x] Delivery email: the message inside, or a "Watch your video" button
- [x] Private video page, with a "not available" message when expired or wrong
- [x] Messages deleted right after delivery, videos 30 days after, unsealed uploads after 48 hours
- [x] Never sends the same letter twice. Failed sends are retried an hour later, up to 3 tries.
- [x] Limit of 5 letters per email per day
- [x] Delivery job locked with a secret
- [x] Secrets only in `.env.local` (never uploaded)

## Your steps

- [x] Stall Supabase project created
- [x] Supabase keys and Gmail app password added to `.env.local`
- [x] **A.** Ran `002_delivery_time.sql` (adds the time)
- [x] **B.** Pushed to github.com/futureselfstall/Futureselfstole as futureselfstall
- [x] **C.** Imported on Vercel, 7 settings added
- [x] **D.** `SITE_URL` = https://futureselfstole.vercel.app, redeployed
- [x] Live test: a message and a video sealed on the live site (test camera)
- [ ] **E.** Paste the 5-minute timer SQL in Supabase SQL Editor (already on your clipboard via `./scripts/scheduler-sql.sh https://futureselfstole.vercel.app`)
- [ ] **F.** Test on a real iPhone and Android phone: a message and a video for 15 minutes from now (step 7)
- [x] **G.** QR code made: `stall-qr-code.png` and `stall-qr-code.svg` (in the folder above `website`). ⬜ Scan-test it, then print
- [ ] Yash deletes the old empty `future-self` project on his own Supabase account
