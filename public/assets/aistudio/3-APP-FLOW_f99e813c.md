# App Flow

## Sign in
Invite email → set password → sign in → role check → Member or Admin area. Forgot password: request link → set new password. Inactive accounts are signed out.

## Member
1. Dashboard: today's status, target progress, feedback.
2. Daily Work Report: fill counts and text, add proof.
3. **Save Draft** (return later) or **Submit Report & Generate PNG**.
4. Preview, download or regenerate the PNG.
5. Previous Reports and My Downloads; My Portfolio; My Performance; Profile.

## Admin
1. Dashboard: totals, charts, pending reports.
2. Open a report → check proofs → **Approve** or **Request Changes** with feedback.
3. Team Members: invite, activate, deactivate, view details.
4. Set targets and scoring weights; view analytics and leaderboard.
5. Portfolios, exports, settings, Facebook integration.

## Report status
| From | Action | To |
|---|---|---|
| Draft | Member submits | Submitted |
| Submitted | Admin starts review | Under Review |
| Submitted or Under Review | Admin approves | Approved |
| Submitted or Under Review | Admin returns | Changes Requested |
| Changes Requested | Member resubmits | Submitted |

Members cannot edit Under Review or Approved reports.

## Failure cases
- PNG fails: report stays saved; member can regenerate.
- Save fails: entries stay on screen with an error message.
- Duplicate date: the existing report opens for editing.
