# 1L Companion

Upload your syllabi, see what's assigned per class day, and jump straight to the actual reading —
case text fetched and print-ready, casebook chapters linked out to a legitimate source. Built for
two people to share a reading schedule.

## Stack

- Next.js 16 (App Router) + Tailwind
- Supabase (Postgres, Auth, Storage) — see `supabase/migrations/0001_init.sql`
- Claude API (`@anthropic-ai/sdk`) for syllabus parsing + digest feedback
- CourtListener's free API for public-domain case law
- Netlify for hosting (`@netlify/plugin-nextjs`)

## One-time setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com).
2. **Run the migration**: open the SQL editor in your Supabase project and paste in
   `supabase/migrations/0001_init.sql` (or `supabase db push` if you have the CLI linked).
3. **Get your API keys** from Project Settings → API: the project URL, the `anon` publishable key,
   and the `service_role` secret key.
4. **Get an Anthropic API key** from [console.anthropic.com](https://console.anthropic.com).
5. Copy `.env.local.example` to `.env.local` and fill in the values:

   ```bash
   cp .env.local.example .env.local
   ```

6. Install dependencies and run the dev server:

   ```bash
   npm install
   npm run dev
   ```

7. Open [http://localhost:3000](http://localhost:3000). Sign up with both your accounts, then link
   them from the **Account** page so you can see each other's reading schedule.

## Deploying to Netlify

1. Push this repo to GitHub (or connect it directly).
2. In Netlify, "Add a new site" → import this repo. The `netlify.toml` already points at
   `@netlify/plugin-nextjs`, so no build config is needed.
3. Add the same environment variables from `.env.local` in Netlify's Site settings → Environment
   variables.
4. Deploy. Netlify's Next.js runtime handles the Next 16 adapter automatically.

## How reading resolution works

- **Cases** are public domain — the app searches CourtListener for the citation/case name, pulls
  the full opinion text, and renders a print-ready page in-app (cached to the database after the
  first fetch).
- **Casebook/textbook chapters** are copyrighted — the app never hosts or redistributes that
  content. Instead it links out to Google Books, WorldCat, and Amazon, and reminds you to check
  your school's library reserve or your casebook's ebook platform first.

## Project structure

- `src/app/(app)/` — authenticated routes (dashboard, syllabus upload, reading detail, account)
- `src/lib/actions/` — server actions (auth, class creation, syllabus upload, partner linking)
- `src/lib/claude.ts` — syllabus parsing + digest feedback via the Claude API
- `src/lib/courtlistener.ts` / `src/lib/resolve.ts` — case law lookup and caching
- `src/proxy.ts` — Next.js 16's replacement for `middleware.ts`; refreshes the Supabase session
  and gates the authenticated routes
- `supabase/migrations/0001_init.sql` — schema, RLS policies (including the shared-visibility
  partner model), and storage bucket policies
