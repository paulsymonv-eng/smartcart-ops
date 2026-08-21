export const APP_TIMEZONE = "Asia/Manila";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const manilaDateTime = new Intl.DateTimeFormat("en-US", {
  timeZone: APP_TIMEZONE,
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

type ManilaParts = {
  month: string;
  day: string;
  year: string;
  hour: string;
  minute: string;
  dayPeriod: string;
};

function readPart(
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
) {
  return parts.find((part) => part.type === type)?.value ?? "";
}

export function getManilaParts(date: Date): ManilaParts {
  const parts = manilaDateTime.formatToParts(date);
  const monthName = readPart(parts, "month");
  const month = MONTHS.find((item) => monthName.startsWith(item)) ?? monthName;

  return {
    month,
    day: readPart(parts, "day"),
    year: readPart(parts, "year"),
    hour: readPart(parts, "hour"),
    minute: readPart(parts, "minute").padStart(2, "0"),
    dayPeriod: readPart(parts, "dayPeriod").replace(/\./g, "").toUpperCase(),
  };
}

export function getManilaDateKey(date: Date) {
  const parts = getManilaParts(date);
  return `${parts.month} ${Number(parts.day)}, ${parts.year}`;
}

export function getTimestampDateKey(timestamp: string) {
  const match = timestamp.match(
    /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2}),\s+(\d{4})/,
  );

  if (!match) {
    return timestamp;
  }

  return `${match[1]} ${Number(match[2])}, ${match[3]}`;
}

export function formatEventTimestamp(date: Date) {
  const parts = getManilaParts(date);
  return `${parts.month} ${Number(parts.day)}, ${parts.year}, ${parts.hour}:${parts.minute} ${parts.dayPeriod}`;
}

const EVENT_TIMESTAMP_PATTERN =
  /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2}),\s+(\d{4}),\s+(\d{1,2}):(\d{2})\s+(AM|PM)$/;

export function parseEventTimestampMs(timestamp: string) {
  const match = timestamp.match(EVENT_TIMESTAMP_PATTERN);
  if (!match) {
    const fallback = Date.parse(timestamp);
    return Number.isFinite(fallback) ? fallback : 0;
  }

  const month = MONTHS.indexOf(match[1] as (typeof MONTHS)[number]);
  const day = Number(match[2]);
  const year = Number(match[3]);
  let hour = Number(match[4]);
  const minute = Number(match[5]);
  const period = match[6];

  if (period === "AM" && hour === 12) {
    hour = 0;
  } else if (period === "PM" && hour !== 12) {
    hour += 12;
  }

  return Date.UTC(year, month, day, hour, minute);
}
