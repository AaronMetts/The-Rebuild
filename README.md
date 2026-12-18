# The 12-Week Rebuild

Personal workout tracker for Aaron. Twelve weeks, six sessions a week: three resistance sessions in order (Resistance 1 Push, Resistance 2 Legs, Resistance 3 Pull), two Zone 2 cardio sessions of 30 to 40 minutes, and one 20-minute high-intensity cardio session. Sessions are not tied to weekdays.

Rule: after 12 weeks of this plan without missing any workouts, additional training gets added.

Training limits: no deep squats or heavy hip hinges (left hip). Protect L5-S1. Keep squats shallow and pain-free, and use supported or seated presses.

Open a session to mark it done, tap it again to clear it. Checks stay in `localStorage` on this phone under `the-rebuild-checks-v2`. Checks from the earlier Dec 7 plan stay untouched under `the-rebuild-checks-v1` and can be viewed, read-only, at the bottom of the page. Nothing is sent anywhere, and nothing starts out checked.

Week 1 starts Monday, December 21, 2026. Week 12 ends Sunday, March 14, 2027. The page opens on the current week in America/Chicago.

This is a static site. `index.html` is at the repo root and uses relative paths, so GitHub Pages can serve it from `main` with no build:

https://aaronmetts.github.io/The-Rebuild/

In the repo settings, set Pages to deploy from the `main` branch, folder `/` (root).
