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
    done: {},
    confirmReset: false,
    saveError: false,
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

  function save() {
    try {
      localStorage.setItem(Rebuild.STORAGE_KEY, JSON.stringify(state.done));
      state.saveError = false;
    } catch (error) {
      state.saveError = true;
    }
  }

  function groupDone(weekNumber, group) {
    return group.sessions.filter((session) => state.done[weekNumber + ":" + session.id] === true).length;
  }

  function weekDone(weekNumber) {
    return Rebuild.GROUPS.reduce((total, group) => total + groupDone(weekNumber, group), 0);
  }

  function sessionCount() {
    return Rebuild.GROUPS.reduce((total, group) => total + group.sessions.length, 0);
  }

  function refreshClock() {
    state.today = Rebuild.todayYMD();
    state.weekday = Rebuild.chicagoWeekday();
  }

  function render(options) {
    const opts = options || {};
    const y = opts.toTop ? 0 : window.scrollY;
    app.innerHTML = markup();
    document.title = "Week " + (state.week + 1) + " · The 12-Week Rebuild";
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

  function markup() {
    const week = Rebuild.WEEKS[state.week];
    const currentIndex = Rebuild.weekIndexFor(state.today);
    const phase = Rebuild.phase(state.today);
    const isCurrent = state.week === currentIndex;
    const showNow = isCurrent && phase === "during";
    const phaseNote = isCurrent && phase === "before"
      ? "Starts December 7."
      : isCurrent && phase === "after"
        ? "Ended February 28."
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
      '<section class="overview" aria-labelledby="overview-title">' +
        '<h2 id="overview-title" class="label">All weeks</h2>' +
        '<div class="week-grid">' + cells + "</div>" +
      "</section>" +
      (state.saveError
        ? '<p class="fine warn" id="save-error" role="alert">This browser blocked saving. Checks will disappear when you leave.</p>'
        : '<p class="fine">Checks stay on this phone.</p>')
    );
  }

  function groupSection(weekNumber, group, showNow) {
    const done = groupDone(weekNumber, group);
    const full = done === group.sessions.length;
    const items = group.sessions.map((session) => sessionButton(weekNumber, session, showNow)).join("");
    const sunday = group.id === "cardio"
      ? '<p class="sunday">Sunday off. Walk, play, recover.</p>'
      : "";
    return (
      '<section class="group" aria-labelledby="heading-' + group.id + '">' +
        '<div class="group-head">' +
          '<h3 class="label" id="heading-' + group.id + '">' + esc(group.title) + "</h3>" +
          '<p class="count' + (full ? " is-full" : "") + '" id="count-' + group.id + '">' +
            done + " of " + group.sessions.length + "</p>" +
        "</div>" +
        '<ul class="sessions">' + items + "</ul>" +
        sunday +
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
        '<span class="wmeta">' + count + " of 8</span>" +
        (flags ? '<span class="wflags">' + flags + "</span>" : "") +
      "</button>"
    );
  }

  function cellLabel(week, count, now, open) {
    const parts = ["Week " + week.number + ", " + week.range, count + " of 8 sessions"];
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
        '<p id="reset-question">Reset Week ' + weekNumber + "? This clears all 8 checks for this week.</p>" +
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

  function toggle(id) {
    if (!/^(?:r[1-4]|c[1-4])$/.test(id)) return;
    const key = state.week + 1 + ":" + id;
    if (state.done[key]) delete state.done[key];
    else state.done[key] = true;
    save();
    render({ focus: "#session-" + id });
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

  function onClick(event) {
    const target = event.target.closest("[data-action]");
    if (!target || !app.contains(target)) return;
    const action = target.getAttribute("data-action");
    if (action === "prev") openWeek(state.week - 1);
    else if (action === "next") openWeek(state.week + 1);
    else if (action === "today") openWeek(Rebuild.weekIndexFor(state.today));
    else if (action === "go") openWeek(Number(target.getAttribute("data-week")));
    else if (action === "toggle") toggle(target.getAttribute("data-id"));
    else if (action === "arm-reset") {
      state.confirmReset = true;
      render({ focus: "#reset-cancel" });
    } else if (action === "cancel-reset") {
      state.confirmReset = false;
      render({ focus: "#reset-arm" });
    } else if (action === "confirm-reset") confirmReset();
  }

  function onChange(event) {
    if (event.target.id !== "week-jump") return;
    openWeek(Number(event.target.value));
  }

  function onKeydown(event) {
    if (event.key !== "Escape" || !state.confirmReset) return;
    state.confirmReset = false;
    render({ focus: "#reset-arm" });
  }

  function onVisible() {
    if (document.visibilityState !== "visible") return;
    const today = Rebuild.todayYMD();
    const weekday = Rebuild.chicagoWeekday();
    if (today === state.today && weekday === state.weekday) return;
    state.today = today;
    state.weekday = weekday;
    render();
  }

  try {
    refreshClock();
    state.week = Rebuild.weekIndexFor(state.today);
    state.done = loadDone();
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
