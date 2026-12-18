globalThis.Rebuild = (function () {
  const PROGRAM_START = "2026-12-21";
  const PROGRAM_END = "2027-03-14";
  const WEEK_COUNT = 12;
  const STORAGE_KEY = "the-rebuild-checks-v2";
  const LEGACY_STORAGE_KEY = "the-rebuild-checks-v1";
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const NOTES = {
    2: { short: "Birthday", text: "48th birthday on December 28." },
    4: { short: "Labs", text: "Labs on January 15." },
    12: { short: "Finish", text: "Finish line. After 12 weeks with no missed workouts, additional training gets added." },
  };

  // Sessions are grouped by type and done in order, on whatever days fit the week.
  const GROUPS = [
    {
      id: "resistance",
      title: "Resistance training",
      hint: "Do these in order: push, then legs, then pull.",
      sessions: [
        { id: "r1", name: "Resistance 1", detail: "Push", when: "1st", weekday: null },
        { id: "r2", name: "Resistance 2", detail: "Legs", when: "2nd", weekday: null },
        { id: "r3", name: "Resistance 3", detail: "Pull", when: "3rd", weekday: null },
      ],
    },
    {
      id: "cardio",
      title: "Cardio",
      hint: "Any days that fit your week.",
      sessions: [
        { id: "c1", name: "Cardio 1", detail: "Zone 2, 30 to 40 min", when: "Any day", weekday: null },
        { id: "c2", name: "Cardio 2", detail: "Zone 2, 30 to 40 min", when: "Any day", weekday: null },
        { id: "c3", name: "Cardio 3", detail: "High-intensity, 20 min", when: "Any day", weekday: null },
      ],
    },
  ];

  const SESSION_COUNT = GROUPS.reduce((total, group) => total + group.sessions.length, 0);

  function utc(ymd) {
    const [year, month, day] = ymd.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  }

  function addDays(ymd, days) {
    const date = new Date(utc(ymd) + days * 86400000);
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const day = String(date.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function formatRange(start, end) {
    const [startYear, startMonth, startDay] = start.split("-").map(Number);
    const [endYear, endMonth, endDay] = end.split("-").map(Number);
    const startLabel = MONTHS[startMonth - 1];
    const endLabel = MONTHS[endMonth - 1];
    if (startYear === endYear && startMonth === endMonth) {
      return `${startLabel} ${startDay}–${endDay}, ${startYear}`;
    }
    if (startYear === endYear) {
      return `${startLabel} ${startDay} – ${endLabel} ${endDay}, ${startYear}`;
    }
    return `${startLabel} ${startDay}, ${startYear} – ${endLabel} ${endDay}, ${endYear}`;
  }

  const WEEKS = Array.from({ length: WEEK_COUNT }, (_, index) => {
    const start = addDays(PROGRAM_START, index * 7);
    const end = addDays(start, 6);
    const number = index + 1;
    return {
      index,
      number,
      start,
      end,
      range: formatRange(start, end),
      note: NOTES[number] || null,
    };
  });

  function weekIndexFor(ymd) {
    const diff = Math.round((utc(ymd) - utc(PROGRAM_START)) / 86400000);
    if (diff < 0) return 0;
    const index = Math.floor(diff / 7);
    return index > WEEK_COUNT - 1 ? WEEK_COUNT - 1 : index;
  }

  function phase(ymd) {
    if (ymd < PROGRAM_START) return "before";
    if (ymd > PROGRAM_END) return "after";
    return "during";
  }

  function todayYMD(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
    const bag = {};
    for (const part of parts) bag[part.type] = part.value;
    return `${bag.year}-${bag.month}-${bag.day}`;
  }

  function chicagoWeekday(date = new Date()) {
    const label = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      weekday: "short",
    }).format(date);
    const map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const key = label.slice(0, 3);
    if (!Object.prototype.hasOwnProperty.call(map, key)) {
      throw new Error("Unrecognized weekday: " + label);
    }
    return map[key];
  }

  function isSessionKey(key) {
    return /^(?:[1-9]|1[0-2]):(?:r[1-3]|c[1-3])$/.test(key);
  }

  function sanitizeDone(parsed) {
    const done = {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return done;
    for (const [key, value] of Object.entries(parsed)) {
      if (value === true && isSessionKey(key)) done[key] = true;
    }
    return done;
  }

  return {
    PROGRAM_START,
    PROGRAM_END,
    WEEK_COUNT,
    STORAGE_KEY,
    LEGACY_STORAGE_KEY,
    SESSION_COUNT,
    GROUPS,
    NOTES,
    WEEKS,
    addDays,
    formatRange,
    weekIndexFor,
    phase,
    todayYMD,
    chicagoWeekday,
    isSessionKey,
    sanitizeDone,
  };
})();
