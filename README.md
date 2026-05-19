# CareerBridge

> Career help should not depend on awkward cold messages.

CareerBridge is a verified, request-based career-support platform for UAE students and fresh graduates. It connects job seekers with helpers who have opted in to offer CV reviews, company insights, and referral consideration.

## Problem

Students and fresh graduates rely on cold LinkedIn messages, WhatsApp groups, and random connections for career help. These requests are awkward, low-quality, or ignored — for both sides.

## Solution

A structured request workflow where:

- **Seekers** create a profile and send respectful, specific requests.
- **Helpers** opt in to help, set limits, and accept/reject/complete on their own terms.
- Referrals are **never guaranteed**; only **referral consideration**.

## MVP Features

- Landing page
- Email/password authentication (Supabase Auth)
- Role selection (seeker or helper, one role per account)
- Seeker & helper profile creation/editing
- Browse real helper profiles with filters
- Match score (industry, help-type, location, target-role)
- Structured request form
- Seeker dashboard (recommended helpers + sent requests)
- Helper dashboard (availability, weekly limit, incoming requests + status updates)
- Polished empty/loading/error states

## Tech Stack

- React 19 + TypeScript
- TanStack Start + TanStack Router (file-based routing)
- Tailwind CSS v4
- shadcn/ui components
- Supabase (Postgres + Auth + RLS)
- Sonner for toasts

## Folder Structure

```
src/
  routes/                 # File-based routes
    index.tsx             # Landing page
    auth.tsx              # Sign in / sign up
    onboarding/
      role.tsx
      seeker.tsx
      helper.tsx
    helpers.tsx           # Browse helpers
    request.$helperProfileId.tsx
    dashboard.tsx
    profile.tsx
  components/             # Reusable UI (Navbar, HelperCard, EmptyState, …)
  lib/
    auth-context.tsx      # Auth + profile context
    match-score.ts        # Match scoring utility
    types.ts              # Shared types
  integrations/supabase/  # Auto-generated client + types
database/
  schema.sql              # Complete one-shot Supabase setup
  seed.sql                # Optional test data
```

## Setup

### 1. Environment variables

`.env` is **not** committed. Copy the template and fill in your own values:

```bash
cp .env.example .env
```

Then set:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_SUPABASE_PROJECT_ID=
```

When running on Lovable Cloud, these are provisioned automatically.

### 2. Database

For a fresh Supabase project, run **`database/schema.sql`** once. It includes
tables, indexes, triggers, RLS policies, security-definer helpers, the safe
helper browse view, and request-safety RPCs.

For an existing Supabase project, run the SQL files in **`supabase/migrations/`**
in chronological filename order (Lovable Cloud applies them automatically; for a
self-hosted setup use `supabase db push` or paste each file into the SQL editor
in order).

### 3. Run locally

```bash
bun install
bun run dev
```

### 4. (Optional) Seed test data

`database/seed.sql` contains example skeleton inserts for local testing. The
app does **not** depend on it — empty states are first-class.

## Request safety rules (enforced in the database)

- Public helper browsing uses `helper_browse_profiles`, which exposes only safe
  helper display fields.
- A seeker cannot have more than one active (`pending`/`accepted`) request
  with the same helper (unique partial index + pre-check).
- Insert is blocked if the helper is incomplete, unavailable, or has hit
  their weekly request limit (rolling 7-day count).
- Insert is blocked if the chosen `request_type` is not in the helper's
  `help_offered`.
- After creation, only `status` may be updated; all other fields are locked
  by trigger.
- Helpers update incoming request statuses through `update_request_status`.

## RLS Notes

- `profiles`: each user reads/updates their own row; helpers can read seeker rows linked via incoming requests; public helper display fields are exposed through `helper_browse_profiles`.
- `seeker_profiles`: owner read/write; helpers read seeker rows only when a request was sent to them.
- `helper_profiles`: owner read/write; public browsing uses `helper_browse_profiles`.
- `requests`: seekers insert/read their own; helpers read incoming and update status only.

Recursive RLS is avoided via `SECURITY DEFINER` helpers (`current_profile_id()`, `current_seeker_profile_id()`, `current_helper_profile_id()`).

## Deploying

The project deploys directly via Lovable Publish. For Vercel-style deploys of the same TanStack Start codebase: `bun run build` produces a server-renderable bundle.

## Future Improvements

- Helper verification workflow
- Reviews after completed requests
- Reports & moderation
- AI request-quality checker
- AI CV summary
- Real-time messaging
- Email notifications
- University partnerships
- Employer dashboard
- Job board

## Disclaimer

CareerBridge does not guarantee jobs, referrals, interviews, or employment. All help is offered at the helper’s discretion.
