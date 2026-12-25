(function () {
  const Rebuild = globalThis.Rebuild;
  const app = document.querySelector("#app");

  if (!app || !Rebuild) {
    if (app) app.textContent = "The tracker files did not load.";
    return;
  }

  const CHECK =
    '<svg viewBox="0 0 16 16" width="18" height="18" focusable="false" aria-hidden="true"><path d="M3.2 8.2 6.5 11.4 12.8 4.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const state = {
    today: "",
    weekday: 0,
    week: 0,
    view: "meals",
    mealDay: "",
    done: {},
    meals: {},
    confirmReset: false,
    confirmMealReset: false,
    saveError: false,
    legacy: null,
    showEarlier: false,
  };

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadDone() {
    let raw;
    try {
      raw = localStorage.getItem(Rebuild.STORAGE_KEY);
    } catch (error) {
      state.saveError = true;
      return {};
    }
    if (!raw) return {};
    try {
      return Rebuild.sanitizeDone(JSON.parse(raw));
    } catch (error) {
      try {
        localStorage.removeItem(Rebuild.STORAGE_KEY);
      } catch (removeError) {
        state.saveError = true;
      }
      return {};
    }
  }

  function loadMeals() {
    let raw;
    try {
      raw = localStorage.getItem(Rebuild.MEAL_STORAGE_KEY);
    } catch (error) {
      state.saveError = true;
      return {};
    }
    if (!raw) return {};
    try {
      return Rebuild.sanitizeMeals(JSON.parse(raw));
    } catch (error) {
      try {
        localStorage.removeItem(Rebuild.MEAL_STORAGE_KEY);
      } catch (removeError) {
        state.saveError = true;
      }
      return {};
    }
  }

  function save() {
    try {
      localStorage.setItem(Rebuild.STORAGE_KEY, JSON.stringify(state.done));
      state.saveError = false;
    } catch (error) {
      state.saveError = true;
    }
  }

  function saveMeals() {
    try {
      localStorage.setItem(Rebuild.MEAL_STORAGE_KEY, JSON.stringify(state.meals));
      state.saveError = false;
    } catch (error) {
      state.saveError = true;
    }
  }

  // Read-only view of checks saved by the earlier plan (Dec 7 to Feb 28). Never written.
  const LEGACY = {
    start: "2026-12-07",
    sessions: [
      { id: "r1", label: "Resistance 1: Hamstrings, glutes, calves" },
      { id: "r2", label: "Resistance 2: Push" },
      { id: "r3", label: "Resistance 3: Pull" },
      { id: "r4", label: "Resistance 4: Quads, calves" },
      { id: "c1", label: "Cardio 1: HIIT & rehab" },
      { id: "c2", label: "Cardio 2: Zone 2, 30 min" },
      { id: "c3", label: "Cardio 3: Zone 2, 30 min" },
      { id: "c4", label: "Cardio 4: Zone 2, 30 min" },
    ],
  };

  function loadLegacy() {
    let raw;
    try {
      raw = localStorage.getItem(Rebuild.LEGACY_STORAGE_KEY);
    } catch (error) {
      return null;
    }
    if (!raw) return null;
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      return null;
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const weeks = [];
    for (let week = 1; week <= 12; week++) {
      const done = LEGACY.sessions.filter((s) => parsed[week + ":" + s.id] === true);
      if (done.length) weeks.push({ week, start: Rebuild.addDays(LEGACY.start, (week - 1) * 7), done });
    }
    return weeks.length ? weeks : null;
  }

  function legacyBlock() {
    if (!state.legacy) return "";
    const weeks = state.legacy.map((item) =>
      '<li><span class="earlier-week">Week ' + item.week + ' (' + esc(Rebuild.formatRange(item.start, Rebuild.addDays(item.start, 6))) + ')</span>' +
        '<span class="earlier-list">' + item.done.map((s) => esc(s.label)).join("; ") + "</span></li>"
    ).join("");
    return (
      '<section class="earlier" aria-labelledby="earlier-title">' +
        '<button type="button" class="text-btn earlier-toggle" id="earlier-title" data-action="toggle-earlier" aria-expanded="' +
          (state.showEarlier ? "true" : "false") + '">' +
          (state.showEarlier ? "Hide" : "Show") + " checks from the earlier plan</button>" +
        (state.showEarlier ? '<ul class="earlier-list-wrap">' + weeks + "</ul>" : "") +
        '<p class="fine earlier-note">Saved on this phone from the Dec 7 plan. Kept for reference and not counted in the new plan.</p>' +
      "</section>"
    );
  }

  function groupDone(weekNumber, group) {
    return group.sessions.filter((session) => state.done[weekNumber + ":" + session.id] === true).length;
  }

  function weekDone(weekNumber) {
    return Rebuild.GROUPS.reduce((total, group) => total + groupDone(weekNumber, group), 0);
  }

  function sessionCount() {
    return Rebuild.SESSION_COUNT;
  }

  function mealChecks(day) {
    return state.meals[day] || {};
  }

  function mealDone(day) {
    const checks = mealChecks(day);
    return Rebuild.MEALS.filter((meal) => checks[meal.id] === true).length;
  }

  function refreshClock() {
    state.today = Rebuild.todayYMD();
    state.weekday = Rebuild.chicagoWeekday();
  }

  function render(options) {
    const opts = options || {};
    const y = opts.toTop ? 0 : window.scrollY;
    app.innerHTML = markup();
    document.title = state.view === "meals"
      ? "Meals · The 12-Week Rebuild"
      : "Week " + (state.week + 1) + " · The 12-Week Rebuild";
    if (opts.focus) {
      const el = app.querySelector(opts.focus);
      if (el) el.focus({ preventScroll: true });
    }
    if (opts.toTop) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    } else if (y) {
      window.scrollTo(0, y);
    }
  }

  function tabs() {
    return (
      '<div class="view-tabs" role="tablist" aria-label="Tracker views">' +
        '<button type="button" class="view-tab" role="tab" id="tab-meals" data-action="view" data-view="meals"' +
          ' aria-controls="panel-meals" aria-selected="' + (state.view === "meals" ? "true" : "false") + '">Daily Meals</button>' +
        '<button type="button" class="view-tab" role="tab" id="tab-workouts" data-action="view" data-view="workouts"' +
          ' aria-controls="panel-workouts" aria-selected="' + (state.view === "workouts" ? "true" : "false") + '">Weekly Workouts</button>' +
      "</div>"
    );
  }

  function saveNote() {
    return state.saveError
      ? '<p class="fine warn" id="save-error" role="alert">This browser blocked saving. Checks will disappear when you leave.</p>'
      : '<p class="fine">Checks stay on this phone.</p>';
  }

  function markup() {
    return tabs() + (state.view === "meals" ? mealsMarkup() : workoutsMarkup());
  }

  function mealsMarkup() {
    const day = state.mealDay;
    const isToday = day === state.today;
    const count = mealDone(day);
    const total = Rebuild.MEAL_COUNT;
    const complete = count === total;
    const items = Rebuild.MEALS.map((meal) => mealButton(day, meal)).join("");
    const width = Math.round((count / total) * 100);

    return (
      '<div id="panel-meals" role="tabpanel" aria-labelledby="tab-meals">' +
        '<div class="picker-block' + (complete ? " is-complete" : "") + '">' +
          '<div class="picker">' +
            '<button type="button" class="step" data-action="prev-day" aria-label="Previous day">Prev</button>' +
            '<h2 id="day-title" class="week-kicker"><span class="week-num">' +
              (isToday ? "Today" : esc(Rebuild.formatDay(day).split(",")[0])) +
            "</span></h2>" +
            '<button type="button" class="step" data-action="next-day" aria-label="Next day">Next</button>' +
          "</div>" +
          '<p id="day-date" class="week-range">' + esc(Rebuild.formatDay(day)) +
            (isToday ? ' <span class="now-pill">Today</span>' : "") + "</p>" +
          (isToday ? "" : '<p class="back-row"><button type="button" class="text-btn" data-action="meal-today">Today</button></p>') +
          '<p class="day-progress" id="meal-progress">' + count + " of " + total + " checked</p>" +
          '<div class="day-bar" aria-hidden="true"><span style="width:' + width + '%"></span></div>' +
          (complete ? '<p class="complete" id="day-complete" role="status">Meals complete</p>' : "") +
        "</div>" +
        '<section class="group meals-group" aria-labelledby="meals-heading">' +
          '<div class="group-head">' +
            '<h3 class="label" id="meals-heading">Daily Meal Checklist</h3>' +
            '<p class="count' + (complete ? " is-full" : "") + '" id="count-meals">' + count + " of " + total + "</p>" +
          "</div>" +
          '<p class="group-hint">Check each item as you eat it. A new day in Chicago time starts a fresh list.</p>' +
          '<ul class="sessions">' + items + "</ul>" +
        "</section>" +
        mealResetBlock(day, isToday) +
        saveNote() +
      "</div>"
    );
  }

  function mealButton(day, meal) {
    const on = mealChecks(day)[meal.id] === true;
    return (
      "<li><button type=\"button\" class=\"session meal" +
        '" id="meal-' + meal.id + '" data-action="toggle-meal" data-id="' + meal.id +
        '" aria-pressed="' + (on ? "true" : "false") + '">' +
        '<span class="box" aria-hidden="true">' + CHECK + "</span>" +
        '<span class="session-copy">' +
          '<span class="session-topline">' +
            '<span class="session-name">' + esc(meal.name) + "</span>" +
            (meal.when ? '<span class="session-when">' + esc(meal.when) + "</span>" : "") +
          "</span>" +
          '<span class="session-detail">' + esc(meal.detail) + "</span>" +
        "</span>" +
      "</button></li>"
    );
  }

  function mealResetBlock(day, isToday) {
    if (!state.confirmMealReset) {
      return '<button type="button" class="ghost" id="meal-reset-arm" data-action="arm-meal-reset">Reset ' +
        (isToday ? "today's meals" : "this day's meals") + "</button>";
    }
    const label = isToday ? "today" : Rebuild.formatDay(day);
    return (
      '<div class="reset-panel" role="group" aria-labelledby="meal-reset-question">' +
        '<p id="meal-reset-question">Reset meals for ' + esc(label) + "? This clears all " +
          Rebuild.MEAL_COUNT + " checks for this day.</p>" +
        '<div class="reset-actions">' +
          '<button type="button" id="meal-reset-cancel" data-action="cancel-meal-reset">Cancel</button>' +
          '<button type="button" id="meal-reset-confirm" class="danger" data-action="confirm-meal-reset">Reset meals</button>' +
        "</div>" +
      "</div>"
    );
  }

  function workoutsMarkup() {
    const week = Rebuild.WEEKS[state.week];
    const currentIndex = Rebuild.weekIndexFor(state.today);
    const phase = Rebuild.phase(state.today);
    const isCurrent = state.week === currentIndex;
    const showNow = isCurrent && phase === "during";
    const phaseNote = isCurrent && phase === "before"
      ? "Starts December 21."
      : isCurrent && phase === "after"
        ? "Ended March 14."
        : "";
    const total = sessionCount();
    const complete = weekDone(week.number) === total;

    const options = Rebuild.WEEKS.map((item) => {
      const note = item.note ? " · " + item.note.short : "";
      const selected = item.index === state.week ? " selected" : "";
      return (
        '<option value="' + item.index + '"' + selected + ">Week " +
        item.number + " · " + esc(item.range) + esc(note) + "</option>"
      );
    }).join("");

    const groups = Rebuild.GROUPS.map((group) => groupSection(week.number, group, showNow)).join("");
    const cells = Rebuild.WEEKS.map((item) => weekCell(item, currentIndex, phase)).join("");

    return (
      '<div id="panel-workouts" role="tabpanel" aria-labelledby="tab-workouts">' +
        '<div class="picker-block' + (complete ? " is-complete" : "") + '">' +
          '<div class="picker">' +
            '<button type="button" class="step" data-action="prev" aria-label="Previous week"' +
              (state.week === 0 ? " disabled" : "") + ">Prev</button>" +
            '<h2 id="week-title" class="week-kicker"><span class="week-num">Week ' + week.number +
              '</span> <span class="week-of">of 12</span></h2>' +
            '<button type="button" class="step" data-action="next" aria-label="Next week"' +
              (state.week === Rebuild.WEEK_COUNT - 1 ? " disabled" : "") + ">Next</button>" +
          "</div>" +
          '<p id="week-range" class="week-range">' + esc(week.range) +
            (showNow ? ' <span class="now-pill">This week</span>' : "") + "</p>" +
          (phaseNote ? '<p class="phase-note">' + esc(phaseNote) + "</p>" : "") +
          (isCurrent ? "" : '<p class="back-row"><button type="button" class="text-btn" data-action="today">Back to this week</button></p>') +
          (complete ? '<p class="complete" id="week-complete" role="status">Week complete</p>' : "") +
        "</div>" +
        '<label class="jump"><span class="jump-label">Jump to week</span>' +
          '<select id="week-jump">' + options + "</select></label>" +
        (week.note ? '<p class="milestone" id="milestone">' + esc(week.note.text) + "</p>" : "") +
        '<div class="groups">' + groups + "</div>" +
        resetBlock(week.number) +
        '<section class="plan-notes" aria-labelledby="plan-title">' +
          '<h2 id="plan-title" class="label">Simple plan: 6 sessions a week</h2>' +
          '<p>3 resistance sessions, in order: push, then legs, then pull. Then 2 Zone 2 sessions of 30 to 40 minutes and 1 high-intensity session of 20 minutes. Do them on whatever days fit your week.</p>' +
          '<p class="plan-rule">Rule: after 12 weeks of this plan without missing any workouts, additional training gets added.</p>' +
          '<p class="plan-limits">Training limits: no deep squats or heavy hip hinges (left hip). Protect your L5-S1 disc. Keep squats shallow and pain-free, and use supported or seated presses.</p>' +
        "</section>" +
        '<section class="overview" aria-labelledby="overview-title">' +
          '<h2 id="overview-title" class="label">All weeks</h2>' +
          '<div class="week-grid">' + cells + "</div>" +
        "</section>" +
        legacyBlock() +
        saveNote() +
      "</div>"
    );
  }

  function groupSection(weekNumber, group, showNow) {
    const done = groupDone(weekNumber, group);
    const full = done === group.sessions.length;
    const items = group.sessions.map((session) => sessionButton(weekNumber, session, showNow)).join("");
    const hint = group.hint ? '<p class="group-hint">' + esc(group.hint) + "</p>" : "";
    return (
      '<section class="group" aria-labelledby="heading-' + group.id + '">' +
        '<div class="group-head">' +
          '<h3 class="label" id="heading-' + group.id + '">' + esc(group.title) + "</h3>" +
          '<p class="count' + (full ? " is-full" : "") + '" id="count-' + group.id + '">' +
            done + " of " + group.sessions.length + "</p>" +
        "</div>" +
        hint +
        '<ul class="sessions">' + items + "</ul>" +
      "</section>"
    );
  }

  function sessionButton(weekNumber, session, showNow) {
    const on = state.done[weekNumber + ":" + session.id] === true;
    const today = showNow && session.weekday === state.weekday;
    return (
      "<li><button type=\"button\" class=\"session" + (today ? " is-today" : "") +
        '" id="session-' + session.id + '" data-action="toggle" data-id="' + session.id +
        '" aria-pressed="' + (on ? "true" : "false") + '">' +
        '<span class="box" aria-hidden="true">' + CHECK + "</span>" +
        '<span class="session-copy">' +
          (today ? '<span class="today-flag">Today</span>' : "") +
          '<span class="session-topline">' +
            '<span class="session-name">' + esc(session.name) + "</span>" +
            '<span class="session-when">' + esc(session.when) + "</span>" +
          "</span>" +
          '<span class="session-detail">' + esc(session.detail) + "</span>" +
        "</span>" +
      "</button></li>"
    );
  }

  function weekCell(week, currentIndex, phase) {
    const count = weekDone(week.number);
    const open = week.index === state.week;
    const now = week.index === currentIndex && phase === "during";
    const complete = count === sessionCount();
    const flags = [
      now ? '<span class="wnow">Now</span>' : "",
      week.note ? '<span class="wnote">' + esc(week.note.short) + "</span>" : "",
    ].filter(Boolean).join("");
    const label = cellLabel(week, count, now, open);
    const width = Math.round((count / sessionCount()) * 100);
    return (
      '<button type="button" class="week-cell' + (complete ? " is-complete" : "") +
        (now ? " is-now" : "") + '" data-action="go" data-week="' + week.index +
        '" aria-pressed="' + (open ? "true" : "false") + '"' +
        (now ? ' aria-current="date"' : "") + ' aria-label="' + esc(label) + '">' +
        '<span class="wnum">' + week.number + "</span>" +
        '<span class="wbar" aria-hidden="true"><span style="width:' + width + '%"></span></span>' +
        '<span class="wmeta">' + count + " of " + sessionCount() + "</span>" +
        (flags ? '<span class="wflags">' + flags + "</span>" : "") +
      "</button>"
    );
  }

  function cellLabel(week, count, now, open) {
    const parts = ["Week " + week.number + ", " + week.range, count + " of " + sessionCount() + " sessions"];
    if (week.note) parts.push(week.note.text);
    if (now) parts.push("Current week");
    if (open) parts.push("Open");
    return parts.join(". ");
  }

  function resetBlock(weekNumber) {
    if (!state.confirmReset) {
      return '<button type="button" class="ghost" id="reset-arm" data-action="arm-reset">Reset this week</button>';
    }
    return (
      '<div class="reset-panel" role="group" aria-labelledby="reset-question">' +
        '<p id="reset-question">Reset Week ' + weekNumber + "? This clears all " + sessionCount() + " checks for this week.</p>" +
        '<div class="reset-actions">' +
          '<button type="button" id="reset-cancel" data-action="cancel-reset">Cancel</button>' +
          '<button type="button" id="reset-confirm" class="danger" data-action="confirm-reset">Reset week</button>' +
        "</div>" +
      "</div>"
    );
  }

  function openWeek(index) {
    if (!Number.isInteger(index) || index < 0 || index >= Rebuild.WEEK_COUNT) return;
    state.week = index;
    state.confirmReset = false;
    render({ toTop: true });
  }

  function openDay(ymd) {
    if (!Rebuild.isYMD(ymd)) return;
    state.mealDay = ymd;
    state.confirmMealReset = false;
    render({ toTop: true });
  }

  function setView(view) {
    if (view !== "meals" && view !== "workouts") return;
    if (state.view === view) return;
    state.view = view;
    state.confirmReset = false;
    state.confirmMealReset = false;
    render({ toTop: true, focus: view === "meals" ? "#tab-meals" : "#tab-workouts" });
  }

  function toggle(id) {
    if (!/^(?:r[1-3]|c[1-3])$/.test(id)) return;
    const key = state.week + 1 + ":" + id;
    if (state.done[key]) delete state.done[key];
    else state.done[key] = true;
    save();
    render({ focus: "#session-" + id });
  }

  function toggleMeal(id) {
    if (!Rebuild.isMealId(id)) return;
    const day = state.mealDay;
    const checks = Object.assign({}, mealChecks(day));
    if (checks[id]) delete checks[id];
    else checks[id] = true;
    if (Object.keys(checks).length) state.meals[day] = checks;
    else delete state.meals[day];
    saveMeals();
    render({ focus: "#meal-" + id });
  }

  function confirmReset() {
    const weekNumber = state.week + 1;
    for (const group of Rebuild.GROUPS) {
      for (const session of group.sessions) {
        delete state.done[weekNumber + ":" + session.id];
      }
    }
    state.confirmReset = false;
    save();
    render({ focus: "#reset-arm" });
  }

  function confirmMealReset() {
    delete state.meals[state.mealDay];
    state.confirmMealReset = false;
    saveMeals();
    render({ focus: "#meal-reset-arm" });
  }

  function onClick(event) {
    const target = event.target.closest("[data-action]");
    if (!target || !app.contains(target)) return;
    const action = target.getAttribute("data-action");
    if (action === "view") setView(target.getAttribute("data-view"));
    else if (action === "prev") openWeek(state.week - 1);
    else if (action === "next") openWeek(state.week + 1);
    else if (action === "today") openWeek(Rebuild.weekIndexFor(state.today));
    else if (action === "go") openWeek(Number(target.getAttribute("data-week")));
    else if (action === "toggle") toggle(target.getAttribute("data-id"));
    else if (action === "prev-day") openDay(Rebuild.addDays(state.mealDay, -1));
    else if (action === "next-day") openDay(Rebuild.addDays(state.mealDay, 1));
    else if (action === "meal-today") openDay(state.today);
    else if (action === "toggle-meal") toggleMeal(target.getAttribute("data-id"));
    else if (action === "toggle-earlier") {
      state.showEarlier = !state.showEarlier;
      render({ focus: "#earlier-title" });
    }
    else if (action === "arm-reset") {
      state.confirmReset = true;
      render({ focus: "#reset-cancel" });
    } else if (action === "cancel-reset") {
      state.confirmReset = false;
      render({ focus: "#reset-arm" });
    } else if (action === "confirm-reset") confirmReset();
    else if (action === "arm-meal-reset") {
      state.confirmMealReset = true;
      render({ focus: "#meal-reset-cancel" });
    } else if (action === "cancel-meal-reset") {
      state.confirmMealReset = false;
      render({ focus: "#meal-reset-arm" });
    } else if (action === "confirm-meal-reset") confirmMealReset();
  }

  function onChange(event) {
    if (event.target.id !== "week-jump") return;
    openWeek(Number(event.target.value));
  }

  function onKeydown(event) {
    if (event.key === "Escape") {
      if (state.confirmMealReset) {
        state.confirmMealReset = false;
        render({ focus: "#meal-reset-arm" });
        return;
      }
      if (state.confirmReset) {
        state.confirmReset = false;
        render({ focus: "#reset-arm" });
      }
      return;
    }
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const tab = event.target.closest('[role="tab"]');
    if (!tab || !app.contains(tab)) return;
    event.preventDefault();
    setView(state.view === "meals" ? "workouts" : "meals");
  }

  function onVisible() {
    if (document.visibilityState !== "visible") return;
    const today = Rebuild.todayYMD();
    const weekday = Rebuild.chicagoWeekday();
    if (today === state.today && weekday === state.weekday) return;
    const wasToday = state.mealDay === state.today;
    state.today = today;
    state.weekday = weekday;
    if (wasToday) state.mealDay = today;
    render();
  }

  try {
    refreshClock();
    state.week = Rebuild.weekIndexFor(state.today);
    state.mealDay = state.today;
    state.done = loadDone();
    state.meals = loadMeals();
    state.legacy = loadLegacy();
    app.addEventListener("click", onClick);
    app.addEventListener("change", onChange);
    document.addEventListener("keydown", onKeydown);
    document.addEventListener("visibilitychange", onVisible);
    render();
  } catch (error) {
    console.error(error);
    app.innerHTML = '<p class="fine warn">The tracker hit a problem loading. Reload the page.</p>';
  }
})();
