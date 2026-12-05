# Learning Log

Agents append an entry at the end of each protected (Red or Amber) session, per `.agents/rules/tutor-mode.md`. The owner reviews it.

<!-- Entry format:
## <date> · <ticket>
- Rung reached: <0–4>
- Concept learned: <one line>
- What tripped me up: <one line>
- Flashcard: Q: <question> / A: <answer>
-->

## 5 Dec 2026 · ticket/v2-m0-cleanup (PR comprehension check)
- Rung reached: n/a (Green ticket; the owner answered the PR comprehension check)
- Concept learned: The proxy only rate-limits and passes requests on (`NextResponse.next()` means "continue to the route", not "allowed in"). Access is decided by Better Auth's handler and by each route checking the session. Sign-in needs its own limiter, keyed per email address as well as per IP, with its counts kept in Redis.
- What tripped me up: I took the proxy's fall-through `NextResponse.next()` to mean that a sign-in request would get access to the resource. In fact the auth handler still checks the credentials. The real risks of a shared limiter are locking out real users, a shared household IP causing lockouts, and per-IP limits not stopping code guessing against one email. Also: never rely on middleware/proxy alone for auth (CVE-2025-29927).
- Flashcard: Q: Why shouldn't sign-in share the general `/api/*` limiter, and why isn't the proxy an auth boundary? / A: Sign-in takes several requests, so a shared 10/hour per-IP budget locks real users out, and per-IP limits don't stop someone guessing codes for one email from many IPs. Sign-in needs its own limit, per email and per IP, stored in Redis. The proxy can be bypassed and only passes requests on, so every route must verify the session itself.
