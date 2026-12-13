# BestLife Admin

Admin dashboard for BestLife (Next.js + Tailwind + Supabase).

## What it shows
- **Overview:** total users, signups (today / 7d / 30d), active users (24h / 7d), onboarding completion, banned users, usage totals, signups chart, top exercises.
- **Users:** searchable, paged list (name, email, phone, goal, joined, last seen) with Ban / Unban.
- **Exercises, Meal plans, Foods:** add, edit, hide or delete the catalogue the app uses (with photo upload).
- **Support** inbox with replies, **Announcements** shown in the app, **Audit log** of every admin action.
- Public **/privacy** and **/terms** pages (drafts — have them reviewed before launch).

## Run
```bash
cp .env.example .env.local      # fill in URL + publishable key
npm install
npm run dev                     # http://localhost:3000
```

## Security
- Uses only the **publishable** key. The service-role key is never used here.
- Access is enforced in the database: the page only opens for users listed in `public.admins`, and every number comes from `admin_*` SQL functions that refuse non-admins (see the `bestlife-backend` repo).
- Admins see totals and the user list, not users' individual logs.
- Add an admin by running `make-admin.sql` from the backend repo.

## Deploy (Vercel)
Add these environment variables in Project Settings → Environment Variables (all environments), then redeploy:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_KEY` (the publishable key, never the service-role key)
