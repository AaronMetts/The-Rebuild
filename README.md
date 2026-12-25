# The 12-Week Rebuild

Personal tracker for Aaron. Daily meals and weekly workouts, checked off on this phone.

Daily Meal Checklist, in order:

1. Meal 1: Eggs, spinach, 1 slice Ezekiel bread
2. Meal 2: Protein shake, blueberries, almonds
3. Meal 3: Chicken and avocado
4. Meal 4: Protein shake, apple or kiwi, healthy fat (almonds, pistachios, or olive oil)
5. Meal 5: Salmon and broccoli (swap for grass-fed beef 1–2x/week)
6. Meal 6 (only if hungry): Protein shake (light on added fat)
7. Water: Plenty throughout the day

Meal checks are keyed by calendar date in America/Chicago, so each new day starts fresh while earlier days stay saved. They live in `localStorage` under `the-rebuild-meals-v1`.

Weekly workouts: twelve weeks, six sessions a week: three resistance sessions in order (Resistance 1 Push, Resistance 2 Legs, Resistance 3 Pull), two Zone 2 cardio sessions of 30 to 40 minutes, and one 20-minute high-intensity cardio session. Sessions are not tied to weekdays.

Rule: after 12 weeks of this plan without missing any workouts, additional training gets added.

Training limits: no deep squats or heavy hip hinges (left hip). Protect L5-S1. Keep squats shallow and pain-free, and use supported or seated presses.

Open a meal or session to mark it done, tap it again to clear it. Workout checks stay in `localStorage` under `the-rebuild-checks-v2`. Checks from the earlier Dec 7 plan stay untouched under `the-rebuild-checks-v1` and can be viewed, read-only, at the bottom of the workouts view. Nothing is sent anywhere, and nothing starts out checked.

Week 1 starts Monday, December 21, 2026. Week 12 ends Sunday, March 14, 2027. The page opens on today's meals and the current week in America/Chicago. The Daily Meals and Weekly Workouts tabs keep the checklists first on a phone; the simple-plan notes sit below the workout checklist.

This is a static site. `index.html` is at the repo root and uses relative paths, so GitHub Pages can serve it from `main` with no build:

https://aaronmetts.github.io/The-Rebuild/

In the repo settings, set Pages to deploy from the `main` branch, folder `/` (root).
