# Dear Future Me: go-live guide

Everything belongs to the stall account **futureselfstall@gmail.com** / GitHub **futureselfstall**.
Nothing should use Yash's accounts.

Do the steps in order. Never paste a secret (Supabase secret key, Gmail app password, CRON_SECRET) into a chat.

---

## Step 1: Database on the stall's Supabase

1. Open <https://supabase.com/dashboard>, signed in as **futureselfstall**.
2. Click **New project**:
   - **Name:** `future-self`
   - **Region:** South Asia (Mumbai)
   - **Plan:** Free
3. Wait about 1 minute until it says the project is ready.
4. Open **SQL Editor → New query**, paste everything from [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. You should see "Success".
   - **Already ran the old `schema.sql` before the time picker was added?** Run [`supabase/002_delivery_time.sql`](supabase/002_delivery_time.sql) the same way instead.
5. Open **Project Settings → API Keys**. You need three values:
   - **Project URL**: `https://xxxx.supabase.co` (also on the project home page)
   - **Publishable key**: `sb_publishable_…`
   - **Secret key**: `sb_secret_…`. Click the eye icon to reveal it.

## Step 2: Gmail app password (stall account)

1. Sign in to Google as **futureselfstall@gmail.com**.
2. Turn on **2-Step Verification**: <https://myaccount.google.com/signinoptions/twosv>
3. Create an **App password** named `Future Self`: <https://myaccount.google.com/apppasswords>
4. Copy the 16 letters and remove the spaces.

## Step 3: Fill in `.env.local` (this file is never uploaded)

Open `website/.env.local` and set:

```
NEXT_PUBLIC_SUPABASE_URL=<Project URL from step 1>
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<Publishable key from step 1>
SUPABASE_SECRET_KEY=<Secret key from step 1>
GMAIL_USER=futureselfstall@gmail.com
GMAIL_APP_PASSWORD=<16 letters from step 2>
SITE_URL=http://localhost:3000
CRON_SECRET=<already filled in, leave it>
```

Then restart the local site and test it: write a message to **futureselfstall@gmail.com** and check that inbox for the confirmation email.

## Step 4: Push the code as futureselfstall

This Mac's terminal is currently signed in to GitHub as **gyash7995-oss**. Switch it to the stall account first:

```bash
gh auth login --hostname github.com --git-protocol https --web
```

Approve the code in the browser **while signed in as futureselfstall**, then:

```bash
gh auth setup-git
```

```bash
gh auth status
```

Check that the **Active account** is `futureselfstall`. Then push:

```bash
cd ~/Desktop/future-self-letters/website
```

```bash
git remote add origin https://github.com/futureselfstall/Futureselfstole.git
```

```bash
git push -u origin main
```

If the push is rejected because the GitHub repo already has a README, run this, then push again:

```bash
git pull --rebase origin main --allow-unrelated-histories
```

To switch the terminal back to Yash later:

```bash
gh auth switch --user gyash7995-oss
```

## Step 5: Put it online with Vercel

1. Open <https://vercel.com/new>, signed in as **futureselfstall** (Continue with GitHub).
2. **Import** the `Futureselfstole` repository. Framework: Next.js (detected automatically).
3. Before clicking Deploy, open **Environment Variables** and add all 7 values from your `.env.local`.
   - For `SITE_URL`, use `https://<your-project>.vercel.app`. You can fix it after the first deploy (step 6).
4. Click **Deploy**.

## Step 6: After the first deploy

1. Copy the live link, for example `https://futureselfstole.vercel.app`.
2. In Vercel, go to **Settings → Environment Variables**, set `SITE_URL` to that link, then **Deployments → ⋯ → Redeploy**.
3. **Turn on the every-5-minutes timer (Supabase pg_cron).** This is what delivers at the exact time people pick. In Supabase, open **SQL Editor → New query**, paste everything from [`supabase/003_scheduler.sql`](supabase/003_scheduler.sql), and click **Run**. The last result should show `deliver-letters | */5 * * * * | true`. The file has no secrets in it: the database makes its own token. If the website address ever changes, edit the address in that file and run it again.
4. In Vercel, **Settings → Cron Jobs** shows `/api/cron/deliver` once a day (03:30 UTC). That's only a **backup** in case the Supabase timer ever stops.

## Step 7: Test the live site on a real phone

| Test | How | Expected |
|---|---|---|
| Message | Open the live link on a phone, write a message to futureselfstall@gmail.com, pick tomorrow | "Sealed" screen + confirmation email |
| Video | Switch to Video, record 10 seconds, pick tomorrow | "Sealed" screen + confirmation email |
| iPhone and Android | Repeat the video test on both | Both work |
| Delivery at a time | Seal a message for **15 minutes from now** | It arrives within about 5 minutes of that time |
| Video delivery | Seal a video for 15 minutes from now | Email with a "Watch your video" button that plays the video |
| Video link | Tap "Watch your video" | Video plays |

To trigger delivery by hand instead of waiting for the timer (`CRON_SECRET` is in `.env.local`). It only sends letters whose time has already passed:

```bash
curl -H "Authorization: Bearer <CRON_SECRET>" https://<your-project>.vercel.app/api/cron/deliver
```

## Step 8: QR code

Turn the live link into a QR code (for example with Canva's QR code app), and print it big.

---

## How it works

- **Seal:** the letter is saved in the Supabase `letters` table. A video uploads straight to the private `videos` storage. A confirmation email is sent from futureselfstall@gmail.com.
- **Every 5 minutes** (Supabase pg_cron → `/api/cron/deliver`): letters whose chosen date **and time** have arrived are emailed, so they arrive within about 5 minutes of the time picked. Vercel runs the same job once a day as a backup. Each letter is "claimed" first, so it can never be sent twice.
  - **Messages** are deleted from the database right after sending.
  - **Videos** are sent as a private link (`/v/<token>`) and deleted **30 days** after sending.
  - Uploads that were never sealed are removed after 48 hours.
  - If sending fails, it's retried an hour later, up to 3 tries. After that it's marked `failed` with the reason in `last_error`.
- **Limits (free plans):** about 180 one-minute videos fit in 1 GB of storage. Gmail allows 500 emails a day. One email address can seal up to 5 letters a day.
- **Times:** people pick the time on their own phone. Emails show the time in India time.
- **Keeping it alive:** free Supabase projects pause after 7 days without use. The 5-minute timer uses the database all day, which keeps it active. Check the Supabase dashboard once a month anyway.
