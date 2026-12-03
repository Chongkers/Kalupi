# Launch checklist

Use the existing Supabase and Vercel projects. If the release is already in production and you have verified the database, cron, and sign-in, start with the phone smoke tests.

## 1. Apply pending database migrations

Check which files in [supabase/migrations](../supabase/migrations) are already applied to production. Apply any pending migrations in filename order before deploying the code that depends on them.

## 2. Check the Vercel deployment

Deploy the release through the existing Vercel project if it has not reached production. Update environment variables if the release introduces or changes a setting.

Check the `/api/daily` cron job on the production deployment. It runs at 9:00 AM Manila time to keep Supabase active and send bill reminders. From Vercel's **Cron Jobs** settings, check that `ok` is true for the database ping. Inspect the `reminders` result separately for errors, skipped runs, and the number sent. With a test account subscribed on a phone and an unpaid bill due that day, verify that the scheduled run delivers the reminder and that tapping it opens the bill.

## 3. Verify production sign-in

Check that signup confirmation and password reset work from the production site. If the domain changes or email links point to the wrong host, check the **Site URL** and **Redirect URLs** under Supabase **Authentication → URL Configuration**.

If signup confirmation is missing, check **Confirm email**. If either email fails to arrive, check the SMTP configuration. If links only work in the browser that requested them, check that Supabase uses the corresponding template below.

| Template | Subject | Body |
|---|---|---|
| Confirm signup | Confirm your Kalupi account | `supabase/templates/confirm-signup.html` |
| Reset password | Reset your Kalupi password | `supabase/templates/reset-password.html` |

These use `token_hash` links, which work on any device. Supabase's default `code` links only work in the browser that asked for the email, so opening one on another phone or in the Gmail app shows "That link expired".

### Enable Google sign-in if needed

Follow these steps if you want to turn on Google sign-in for an environment where it is disabled. If it is already enabled, use the Google sign-in smoke test.

1. In Google Auth Platform, configure the Kalupi consent screen and create a **Web application** OAuth client. Add the Kalupi site origin under **Authorized JavaScript origins** and the callback URL shown by Supabase under **Authorized redirect URIs**.
2. In Supabase → Authentication → Sign In / Providers → Google, enter the Google client ID and secret and enable Google. Store the secret in Supabase.
3. Confirm the Supabase redirect allowlist covers `/auth/google/callback` on each Kalupi origin where Google sign-in will be offered. The app can append a `next` query parameter for tracker invites.
4. Set `GOOGLE_AUTH_ENABLED=true` in Vercel for the configured environments and redeploy. For local OAuth testing, set it in `.env.local` and allow the local origin in Supabase.

See the [Supabase setup guide for Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

## 4. Install on the phones

- **iPhone**: open the site in Safari → Share → Add to Home Screen.
- **Android**: open it in Chrome → menu → Install app.

Open it once online after installing so it can download your data; after that it works offline.
Do one screenshot scan online too, so the reader is saved for offline scans.

## 5. Smoke test

- [ ] On a signed-in device, open an existing `/` bookmark and confirm it reaches `/app`. In a signed-out browser, confirm `/` opens the public homepage
- [ ] Open an existing home-screen install online after updating, then reopen it offline and confirm the dashboard is usable
- [ ] Both people sign up and log in on their phones
- [ ] Open a signup confirmation link in a fresh browser, then verify that the account can sign in
- [ ] Request a password reset, complete it in a fresh browser, then sign in with the new password
- [ ] When Google is enabled, sign in through Google and accept a tracker invite through the Google flow
- [ ] Airplane mode: add, edit and delete an entry; turn it off; check the other device
- [ ] Create a tracker, invite the other person, both add money, totals match on both phones
- [ ] Scan a GCash or bank screenshot and check the amount
- [ ] History shows last month's report; "Save as PDF" prints cleanly

## 6. Deleting an account (on request)

Settings → Delete account opens an email to `CONTACT_EMAIL` ([src/lib/legal.ts](../src/lib/legal.ts)). The Privacy Policy promises it's done within 7 days.

1. Check the request came **from the account's own email**. If it didn't, reply asking them to send it from that address.
2. Supabase → Authentication → Users → find the email → **Delete user**. This deletes their profile and, through `on delete cascade`, all their accounts, categories, budgets, transactions, presets, tracker memberships, invites and settle-up data.
   - Shared trackers they **created** stay for the other members, but have no owner (nobody can archive them). Their contributions disappear, so the tracker total goes down.
3. Supabase → Storage → `avatars` → delete the folder named after their user id (their profile picture), if there is one.
4. Reply to confirm it's done.

Their devices still hold a local copy until they log out there; the next sync fails because the account is gone.
