# Technical design

## Current
Static HTML/JavaScript, Supabase (Auth, PostgreSQL, Storage), html-to-image. Tailwind CDN on the Stitch screens.

| Table | Purpose |
|---|---|
| profiles | name, email, role, status, member number |
| daily_reports | one row per member per date; counts stored as JSON; feedback; PNG path |
| report_revisions | earlier versions of edited reports |

Storage: private bucket `reports`, folder per member. Exact definitions are in site/schema.sql.

## Security
Row Level Security on all three tables. Role checks happen in the database. Only the anon key is in the browser.

## Still to design
report_attachments, portfolio_items, daily_targets, scoring_weights, notifications, audit_logs, facebook_connections, facebook_pages, profile photo. Each needs RLS. The Meta integration needs server functions for OAuth and tokens.

## Before production
Replace the Tailwind CDN with a built stylesheet. Add pagination (history loads at most 1000 rows).
