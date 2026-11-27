# Testing Checklist: Map, Donations, Google Sign-In

How to get each key: [CREDENTIALS.md](./CREDENTIALS.md) (sections 5 and 6).

## 1. Add these to your `.env` files

`backend/.env` (new lines only; the full list is in `backend/.env.example`):

```env
FRONTEND_URL=http://localhost:3000
XENDIT_SECRET_KEY=xnd_development_...
XENDIT_CALLBACK_TOKEN=...
GOOGLE_CLIENT_ID=....apps.googleusercontent.com
```

`frontend/.env`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_GOOGLE_CLIENT_ID=....apps.googleusercontent.com
```

Restart both dev servers after editing (`NEXT_PUBLIC_*` values only load at start or build).

On Vercel, add the same variables to each project, then **redeploy**. In production, `FRONTEND_URL` is your deployed frontend URL.

## 2. Automated tests

```bash
cd backend
npm test
```

- [ ] `tests/donation.webhook.test.ts`: wrong token rejected, paid counted once, repeats ignored, mismatched invoice ignored, expiry handled
- [ ] `tests/auth.google.test.ts`: new guardian created, existing guardian linked, shelter accounts refused, bad token refused

## 3. Map

- [ ] Homepage → "Where they came from": the map is pinned on **Cavite State University – Tanza Campus**, Bagtas
- [ ] The map loads on a phone-width screen too

## 4. Donations (Xendit **test mode**)

**Without keys**
- [ ] Leave `XENDIT_SECRET_KEY` empty: the form shows, but the Give button is greyed out with "Online giving opens soon"

**Pet Guardian side** (logged in as a guardian)
- [ ] The sidebar has a **Donations** tab showing the current fundraiser and a Give button
- [ ] Give while logged in, with name and email left blank: Xendit's receipt uses your account name and email
- [ ] After paying, the gift is listed under **Your donations**, marked Paid, with the "given in total" amount

**Staff side** (log in as Admin, or as Staff in the **Donations** department)
- [ ] The **Donations** tab shows in the sidebar; it's hidden for Rescue / Vet / Adoption staff
- [ ] **New fundraiser**: title, story, goal, closing date, linked animal → it appears on the homepage with the animal's photo
- [ ] Edit it: the changes show on the homepage
- [ ] **General fund**: "Who is it for?" → **All animals (general fund)**, upload a cover photo → the homepage and the guardian tab show that photo with "For all the animals"
- [ ] For an animal with no upload → the animal's own photo is used; upload one → the uploaded photo replaces it; **Remove uploaded photo** → back to the animal's photo
- [ ] A file that isn't JPG/PNG/WEBP, or is over 5 MB, is refused
- [ ] Super Admin → **Activity log** shows "started the fundraiser …"

**Donor side** (logged out is fine)
- [ ] Homepage → Donate: choose ₱250 or type an amount → "Give ₱…" opens Xendit's checkout
- [ ] Amounts under ₱20 show an error and don't open checkout
- [ ] Pay with a test method (in test mode Xendit shows a "simulate payment" option or test card numbers)
- [ ] You land on `/donate/thanks`: it shows "Almost there…" and then "Thank you." once the webhook arrives
- [ ] The homepage total and donor count went up **once**
- [ ] The staff fundraiser page lists the donation as **Paid**, with the payment method
- [ ] Ticking "Don't show my name" makes it show as **Anonymous** to staff
- [ ] Cancel or close the checkout → the thanks page says the payment didn't go through, and the total is unchanged
- [ ] In Xendit → Webhooks, **resend** the same paid callback → the total does **not** go up again
- [ ] Pay while logged in as a Pet Guardian → the thanks page button says **Back to my donations** and opens the dashboard; logged out → **Back to the fundraiser** (homepage)
- [ ] **Goal reached** (tip: make a fundraiser with a ₱100 goal and give ₱100 or more):
  - it closes by itself: the homepage says "We reached the goal!", the form is gone, and staff see **Goal reached**
  - every donor who left an email (and every logged-in guardian) gets one "fully funded" thank-you email showing their total; check the spam folder too
  - resending the same paid webhook from Xendit does **not** send the emails again
  - SMTP must be set on the Vercel backend, otherwise the emails are skipped and logged as "Some thank-you emails were not sent"
- [ ] **Close fundraiser** → the homepage says it's closed and the form is gone; **Reopen** brings it back

**Webhook problems?** Check the backend logs for `Xendit webhook with a wrong or missing callback token` (wrong `XENDIT_CALLBACK_TOKEN`). If nothing is logged at all, Xendit can't reach your URL (localhost: use ngrok).

## 5. Google sign-in

- [ ] Without `NEXT_PUBLIC_GOOGLE_CLIENT_ID`: no Google button on `/sign-in` or `/sign-up`
- [ ] With it: "Continue with Google" on `/sign-in`, "Sign up with Google" on `/sign-up`
- [ ] **New Google account** → a popup opens, then you land on `/dashboard` as a Pet Guardian, with no email code step
- [ ] Log out and sign in with Google again → the same account (no duplicate in Super Admin → Guardians)
- [ ] **Existing guardian** (signed up with a password, same Gmail) → Google logs into that account, and the password login still works
- [ ] A Google-only guardian can set a password through **Forgot password**
- [ ] Use a Google account whose email belongs to a **shelter account** → error: "Shelter accounts log in with their email and password"
- [ ] The new guardian can fill in their profile and submit verification documents as usual

**Google button problems?**
- "The given origin is not allowed": add the exact frontend URL to **Authorized JavaScript origins** (it can take a few minutes to apply)
- "Access blocked" or the app isn't verified: add your Gmail under OAuth consent screen → **Test users**
- If the button doesn't appear, check that `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set and the dev server was restarted
