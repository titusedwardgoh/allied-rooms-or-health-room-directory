const MELBOURNE = "Australia/Melbourne";

function pad(value) {
  return String(value).padStart(2, "0");
}

function melbourneYmd(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-AU", {
      timeZone: MELBOURNE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
  };
}

function monthKey(year, month) {
  return `${year}-${pad(month)}`;
}

function dayKey(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function formatMonthLabel(year, month) {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-AU", {
    timeZone: "UTC",
    month: "short",
  });
}

function formatDayLabel(year, month, day, withYear = false) {
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-AU", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

function shiftUtcDate(year, month, day, deltaDays) {
  const date = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

export function monthlyCountSeriesFromAugust(dates, { now = new Date() } = {}) {
  const today = melbourneYmd(now);
  if (!today) return [];

  const startYear = today.month >= 8 ? today.year : today.year - 1;
  const points = [];
  const counts = new Map();

  let year = startYear;
  let month = 8;
  while (year < today.year || (year === today.year && month <= today.month)) {
    const key = monthKey(year, month);
    counts.set(key, 0);
    points.push({
      key,
      label: formatMonthLabel(year, month),
      year,
      tooltip: `${formatMonthLabel(year, month)} ${year}`,
      showLabel: true,
      count: 0,
    });
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  for (const value of dates) {
    const parts = melbourneYmd(value);
    if (!parts) continue;
    const key = monthKey(parts.year, parts.month);
    if (!counts.has(key)) continue;
    counts.set(key, counts.get(key) + 1);
  }

  return points.map((point) => ({
    ...point,
    count: counts.get(point.key) || 0,
  }));
}

export function dailyCountSeries(dates, { days = 30, now = new Date() } = {}) {
  const today = melbourneYmd(now);
  if (!today) return [];

  const points = [];
  const counts = new Map();

  for (let i = days - 1; i >= 0; i -= 1) {
    const parts = shiftUtcDate(today.year, today.month, today.day, -i);
    const key = dayKey(parts.year, parts.month, parts.day);
    counts.set(key, 0);
    points.push({
      key,
      label: formatDayLabel(parts.year, parts.month, parts.day),
      year: parts.year,
      tooltip: formatDayLabel(parts.year, parts.month, parts.day, true),
      showLabel: i === days - 1 || i === 0 || parts.day === 1 || i % 5 === 0,
      count: 0,
    });
  }

  for (const value of dates) {
    const parts = melbourneYmd(value);
    if (!parts) continue;
    const key = dayKey(parts.year, parts.month, parts.day);
    if (!counts.has(key)) continue;
    counts.set(key, counts.get(key) + 1);
  }

  return points.map((point) => ({
    ...point,
    count: counts.get(point.key) || 0,
  }));
}
