import { MONTHS_CA } from "./format";

/**
 * The committee's outreach periods and IAESTE's offer deadlines. Both repeat
 * every campaign, so they are month and day only.
 */
const PERIODS = [
  { from: "09-01", to: "12-15" },
  { from: "12-16", to: "03-31" },
  { from: "04-01", to: "06-15" },
] as const;

/**
 * IAESTE España fixes the exact days each year and only "mid-month" holds
 * from one to the next, so the 15th is for ordering and never shown.
 */
const DEADLINES = [
  { around: "12-15", label: "primera data límit d'ofertes" },
  { around: "01-15", label: "segona data límit d'ofertes" },
  { around: "03-15", label: "nominacions dels estudiants" },
] as const;

/** Days either side of the 15th in which a deadline may or may not be over. */
const UNCERTAIN_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export type CalendarState = "past" | "current" | "next";

const madridDay = new Intl.DateTimeFormat("en-CA", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "Europe/Madrid",
  year: "numeric",
});

/** `2026-12-17`, on Madrid's calendar. */
function dayKey(date: Date): string {
  const parts = madridDay.formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

/** `2026-12-15` → `15 des`. */
function shortDay(key: string): string {
  return `${Number(key.slice(8))} ${MONTHS_CA[Number(key.slice(5, 7)) - 1]}`;
}

/** The periods and deadlines of the campaign that starts in `firstMonth`. */
export function outreachCalendar(
  firstMonth: string,
  contacts: readonly { at: string }[],
  now: Date,
) {
  const year = Number(firstMonth.slice(0, 4));
  const dated = (day: string) => `${day >= "09" ? year : year + 1}-${day}`;
  const today = dayKey(now);
  const contactDays = contacts.map((contact) => dayKey(new Date(contact.at)));

  const periods = PERIODS.map((period) => {
    const from = dated(period.from);
    const to = dated(period.to);
    const state: CalendarState =
      today > to ? "past" : today < from ? "next" : "current";
    return {
      contacts: contactDays.filter((day) => day >= from && day <= to).length,
      daysLeft: state === "current" ? daysBetween(today, to) : null,
      key: from,
      label: `${shortDay(from)} – ${shortDay(to)}`,
      state,
    };
  });

  const deadlines = DEADLINES.map(({ around, label }) => {
    const day = dated(around);
    const ahead = daysBetween(today, day);
    const state: CalendarState =
      Math.abs(ahead) <= UNCERTAIN_DAYS
        ? "current"
        : ahead < 0
          ? "past"
          : "next";
    return {
      key: day,
      label,
      state,
      when: `mitjan ${MONTHS_CA[Number(day.slice(5, 7)) - 1]}`,
    };
  });

  return { deadlines, periods };
}
