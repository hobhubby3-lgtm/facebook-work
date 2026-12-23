# Implementation Plan

| Phase | Work | Done when | Now |
|---|---|---|---|
| 1 | Setup, auth, roles, schema | Admin and member sign in; data is private | Code written, untested |
| 2 | Daily report form, drafts, submit | Data persists; no duplicates | Code written, untested |
| 3 | PNG, storage, history, photo, preview | Download works on phone and desktop | Partly written |
| 4 | Reviews, team management, attachments | Full review cycle inside the app | Partly written (review only) |
| 5 | Targets, dashboards, analytics, leaderboard | Numbers match saved records | Not built (basic totals only) |
| 6 | Notifications, portfolio, exports, settings | All actions work | Not built (basic CSV only) |
| 7 | Meta integration | Approved permissions; no fake data | Not built |

## Rules for every phase
Connect the matching Stitch screen, replace sample data with real data, add RLS for new tables, and check the acceptance tests before moving on.
