import type { components } from "@repo/api-client";

import { MONTHS_CA } from "./format";

/** `GET /v1/admin/analytics/outreach`. */
export type OutreachReport = components["schemas"]["OutreachReport"];
export type OutreachMember = components["schemas"]["OutreachMember"];
export type OutreachReportContact =
  components["schemas"]["OutreachReportContact"];
export type OutreachMonth = components["schemas"]["OutreachMonth"];
export type OutreachAccount = components["schemas"]["OutreachAccount"];
/** `GET /v1/admin/members/{userId}/outreach` and `/v1/admin/profile/outreach`. */
export type MemberOutreach = components["schemas"]["MemberOutreach"];

/**
 * `unavailable` is its own case because a 503 with `UPSTREAM_UNAVAILABLE` is
 * Odoo being unreachable or unconfigured, not our API failing: the two need
 * different copy and different next steps.
 */
export type OutreachResult<T> =
  | { status: "ok"; data: T }
  | { status: "forbidden" }
  | { status: "notFound" }
  | { status: "unavailable"; message: string }
  | { status: "error"; message: string };

/** `1149` → `1.149`. Catalan groups thousands with a full stop. */
export function formatCount(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const negative = value < 0;
  const digits = Math.abs(Math.trunc(value)).toString();
  let grouped = "";
  for (let i = 0; i < digits.length; i += 1) {
    const fromEnd = digits.length - i;
    if (i > 0 && fromEnd % 3 === 0) grouped += ".";
    grouped += digits[i];
  }
  return negative ? `-${grouped}` : grouped;
}

/**
 * Bar widths. One company out of a month's 185 is under 1% and would render
 * as an invisible sliver, so a non-zero value always draws something. Zero
 * draws nothing, the one case that must read as empty.
 */
export const MIN_BAR_PERCENT = 1.5;

export function barWidthPercent(value: number, max: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(max)) return 0;
  if (value <= 0 || max <= 0) return 0;
  const percent = (value / max) * 100;
  return Math.min(
    100,
    Math.max(MIN_BAR_PERCENT, Math.round(percent * 10) / 10),
  );
}

/**
 * Deep link to one lead in Odoo. `/odoo/<action>/<id>` is the URL scheme of
 * the SaaS instance we point at; the base is the shared `ODOO_URL` constant so
 * this module never grows an origin of its own.
 */
export function odooLeadUrl(base: string, id: number): string {
  return `${base.replace(/\/+$/, "")}/odoo/crm/${id}`;
}

/** `2026-10` → `oct`. */
export function formatMonthKey(key: string): string {
  return MONTHS_CA[Number(key.slice(5)) - 1] ?? key;
}

/**
 * How one month reads against the target.
 *
 * `free` is a month that asks nothing of this person: before or while they
 * joined, or summer. It must never look like a missed one.
 */
export type MonthState = "met" | "short" | "free";

export function monthState(
  month: Pick<OutreachMonth, "contacts" | "due">,
  target: number,
): MonthState {
  if (month.contacts >= target) return "met";
  return month.due ? "short" : "free";
}

/** The headline split of a roster: who took part and who cannot yet. */
export function rosterSummary(
  members: readonly Pick<OutreachMember, "account" | "total">[],
) {
  const count = (test: (member: (typeof members)[number]) => boolean) =>
    members.filter(test).length;
  return {
    contacting: count((member) => member.total > 0),
    members: members.length,
    noAccount: count((member) => member.account === "none"),
    portal: count((member) => member.account === "portal"),
  };
}

/** Contacts that count for no member, split by why. */
export function uncredited(
  contacts: readonly Pick<OutreachReportContact, "member" | "shared">[],
) {
  const without = contacts.filter((contact) => contact.member === null);
  const shared = without.filter((contact) => contact.shared).length;
  return { other: without.length - shared, shared };
}
