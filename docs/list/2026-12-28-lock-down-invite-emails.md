---
summary: Only captains and organization staff can make the app send an invite email, with a daily limit per sender
kind: task
added: 2026-12-28
checked: 2026-12-28
---

Ed, 2026-12-28: app email goes through Jack's MXroute mailbox, which several of
his web apps share, and MXroute suspends a mailbox that sends more than 400
emails an hour (all apps together). A suspension would also stop sign-in codes.
So links, the Player Pool and team requests are the main way in; the captain's
Invite request system has no "we email it for you" option
(docs/guides/invite-request-system.md).

The gap today: the `send-invite` edge function only checks that the caller is
signed in. Any signed-in player could make it send emails.

To build: `send-invite` refuses unless the caller is the team's captain (team
invite) or staff of the placeholder's organization, and each sender gets a
daily cap with a plain "you've hit today's limit" message.
