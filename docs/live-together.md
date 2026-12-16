# Live together: setup

Live together needs a Supabase project for sign-in and live positions. The free tier is enough to start.

## 1. Create the project

1. Sign in at supabase.com and create a project (any name, a region near your users).
2. In **Project settings › API**, copy the **Project URL** and the **anon public** key.

## 2. Create the database

Open **SQL Editor**, paste all of `supabase/migrations/20261216000000_live_together.sql`, and run it.
It creates the tables, turns on row-level security with no policies (so the app can't read tables
directly), and adds the functions the app calls. PostGIS is switched on by the first line.

## 3. Sign-in by email link

Stroll signs people in with an emailed link that opens the app (PKCE: it only works on the phone that
asked for it). In **Authentication › URL Configuration**, set the Site URL to `stroll://auth-callback`
and add `stroll://**` to the redirect URLs.

Supabase's built-in email sender sends at most 2 emails an hour and, on the free plan, its templates
can't be edited. Before more than a couple of people join, add an SMTP provider under
**Authentication › Emails › SMTP settings**. That raises the limit and allows editing the templates,
for example to also show the code (`{{ .Token }}`), which the sign-in screen accepts as a fallback.

## 4. Point the app at it

Copy `.env.example` to `.env` and fill in the URL and anon key, then rebuild the app.
Without them the People tab says Live together isn't set up, and everything else works as before.

## Privacy rules (enforced by the database)

- Positions are shared only during a workout, and a workout's points are deleted when it ends.
- Friends and group members never see positions within 200 m (or 500 m, the person's choice) of where
  a workout started.
- Only people who confirmed they're 18 or older share live positions. "Go invisible" shares nothing.
- Area activity is anonymous and only shown when at least 3 people are in an area (about 1 km across).
- Friendships only come from invite links. There is no search, so strangers can't find anyone.
- Blocking ends the friendship and hides both people from each other.

## Previewing without a project

`EXPO_PUBLIC_SOCIAL_DEMO=1 npx expo start --web` shows the screens with made-up people in Hyde Park.

## Testing the SQL

The migration was tested on PostgreSQL 16 with PostGIS 3, with small stand-ins for Supabase's `auth`
schema: friends see each other only beyond the hidden start zone, strangers and blocked people see
nothing, minors and invisible people are never shown, areas need 3 people, and ending a workout deletes
its points.
