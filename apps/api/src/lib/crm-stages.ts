/**
 * Facts about the `iaestelleida` CRM that Odoo cannot tell us, and the date
 * handling that goes with it.
 */

/** `Prospectes`, the stage every company starts the campaign in. */
export const PROSPECT_STAGE_ID = 44;

/**
 * Pipeline order for display. Declared rather than read from
 * `crm.stage.sequence`, which puts one of the two "No interessats" stages
 * after the won one. Stages missing from this list sort last.
 */
export const STAGE_ORDER = [44, 45, 46, 48, 8, 54, 47] as const;

export function stageRank(id: number): number {
  const at = (STAGE_ORDER as readonly number[]).indexOf(id);
  return at === -1 ? STAGE_ORDER.length : at;
}

/**
 * Odoo serialises datetimes as naive UTC — `"2026-03-19 15:10:47"`, with no
 * zone suffix. `new Date()` parses that as **local** time, which on a
 * Europe/Madrid box is an hour off in winter and two in summer, enough to
 * move a timestamp across a day boundary. Always parse through here.
 */
export function parseOdooDatetime(value: string): Date | null {
  const date = new Date(`${value.trim().replace(" ", "T")}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}
