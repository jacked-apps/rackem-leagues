---
summary: Finish checking production email - the sign-in code and the new-user welcome email
kind: task
added: 2026-04-21
checked: 2026-12-22
owner: both
---

**Decided 2026-11-19:** app email goes through **MXroute**, which we already pay
for, instead of adding a paid service. Supabase Auth on **staging stays on the
built-in mailer** as a sandbox. Our own functions (invites) get the MXroute
secrets on staging too, so Ed can try invites there first.

**Part 1: production sign-in email: DONE 2026-11-23.** Jack set MXroute as
production Supabase Auth's mail server (`docs/ops/mxroute-production-email.md`).
The DNS check passes all four records. A reset email reached Gmail's inbox from
`noreply@rackemleagues.com` with SPF, DKIM and DMARC all PASS. Still to try: the
code sign-in and the new-user welcome email (runbook Step 6, items 2-4).

**Part 2: email invites: DONE 2026-12-22.** Ed sent himself a real invite from staging and it reached his Gmail inbox (not spam). Turned on for production in the email-invites-live PR; it reaches players with the next release, together with the send-invite CORS fix (#337).


