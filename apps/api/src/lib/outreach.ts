import type { OutreachPerson } from "@repo/db/repositories";

import { PROSPECT_STAGE_ID, stageRank } from "./crm-stages";

/**
 * Turns the CRM's stage history into "who contacted which company, when".
 * Pure: no I/O and no clock, so every figure is reproducible in a test.
 *
 * The rule: a company counts for whoever moves it out of `Prospectes`, in the
 * month they moved it, once per campaign. Sending it back within the campaign
 * undoes the contact. Who the lead is assigned to does not matter, and neither
 * does a written note — the stage move is the one thing people reliably record.
 */

/** Companies each member is asked to contact every month. */
export const MONTHLY_TARGET = 5;

/** Nobody calls companies in July and August. */
const SUMMER_MONTHS = new Set(["07", "08"]);

/**
 * Odoo's built-in administrator, always user 2. Here it is the shared "IAESTE
 * Admin" login, so a contact made with it cannot be credited to a person.
 */
export const SHARED_ODOO_USER_ID = 2;

export interface CrmMove {
  leadId: number;
  at: Date;
  /** null when the author has no Odoo user. */
  odooUserId: number | null;
  from: number;
  to: number;
}

/** A call, email or note somebody wrote on a company. */
export interface CrmLog {
  leadId: number;
  at: Date;
  odooUserId: number | null;
}

export interface CrmAccount {
  id: number;
  /** Lowercase login and contact address. */
  emails: string[];
  /** A portal account signs in but cannot open the CRM. */
  portal: boolean;
}

export interface CrmCompany {
  id: number;
  name: string;
  stageId: number;
  stageName: string;
  active: boolean;
  ownerName: string | null;
  hasPhone: boolean;
  hasEmail: boolean;
}

export interface CrmSnapshot {
  fetchedAt: Date;
  /** Oldest first. */
  moves: CrmMove[];
  logs: CrmLog[];
  accounts: CrmAccount[];
  companies: CrmCompany[];
}

export interface OutreachCampaign {
  id: string;
  label: string;
  startsAt: Date;
  endsAt: Date;
}

export interface Contact {
  leadId: number;
  company: string;
  at: string;
  /** Where the company sits today, or null once it is deleted in Odoo. */
  stageName: string | null;
  /** The person who moved it also wrote a call, email or note on it. */
  hasLog: boolean;
}

/** `none`: no Odoo account. `portal`: one that cannot open the CRM. */
export type AccountState = "ok" | "portal" | "none";

const madridMonth = new Intl.DateTimeFormat("en-CA", {
  month: "2-digit",
  timeZone: "Europe/Madrid",
  year: "numeric",
});

/** `2026-10`, on the committee's calendar rather than in UTC. */
export function monthKey(date: Date): string {
  const parts = madridMonth.formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}`;
}

function nextMonth(key: string): string {
  const [year, month] = key.split("-").map(Number) as [number, number];
  return month === 12
    ? `${year + 1}-01`
    : `${year}-${String(month + 1).padStart(2, "0")}`;
}

/** Every month from the campaign's start to today, or to its end if over. */
export function campaignMonths(
  campaign: OutreachCampaign,
  now: Date,
): string[] {
  // The end is exclusive: a campaign ending on 1 September has no September.
  const last = monthKey(
    new Date(Math.min(now.getTime(), campaign.endsAt.getTime() - 1)),
  );
  const months: string[] = [];
  for (
    let key = monthKey(campaign.startsAt);
    key <= last;
    key = nextMonth(key)
  ) {
    months.push(key);
  }
  return months;
}

/** The target starts the month after joining and pauses in summer. */
export function isDue(month: string, joinedAt: Date | null): boolean {
  if (!joinedAt || SUMMER_MONTHS.has(month.slice(5))) return false;
  return month > monthKey(joinedAt);
}

interface CreditedMove extends CrmMove {
  hasLog: boolean;
}

/**
 * Each company's standing move out of `Prospectes` within the campaign: the
 * first since it was last sent back there, if it ever was. The yearly reset
 * therefore belongs right at a campaign's start, or it undoes the contacts
 * made before it.
 */
export function contactsIn(
  snapshot: CrmSnapshot,
  campaign: OutreachCampaign,
): CreditedMove[] {
  const within = (at: Date) => at >= campaign.startsAt && at < campaign.endsAt;
  const logged = new Set(
    snapshot.logs
      .filter((log) => log.odooUserId !== null && within(log.at))
      .map((log) => `${log.leadId}:${log.odooUserId}`),
  );
  const standing = new Map<number, CreditedMove>();
  for (const move of snapshot.moves) {
    if (!within(move.at)) continue;
    if (move.to === PROSPECT_STAGE_ID) standing.delete(move.leadId);
    else if (move.from === PROSPECT_STAGE_ID && !standing.has(move.leadId)) {
      standing.set(move.leadId, {
        ...move,
        hasLog: logged.has(`${move.leadId}:${move.odooUserId}`),
      });
    }
  }
  return [...standing.values()];
}

/** A person's own Odoo accounts: matched by email, the shared login excluded. */
function accountsOf(person: OutreachPerson, snapshot: CrmSnapshot) {
  const accounts = snapshot.accounts.filter(
    (account) =>
      account.id !== SHARED_ODOO_USER_ID &&
      account.emails.some((email) => person.emails.includes(email)),
  );
  const state: AccountState = accounts.some((account) => !account.portal)
    ? "ok"
    : accounts.length > 0
      ? "portal"
      : "none";
  return { ids: new Set(accounts.map((account) => account.id)), state };
}

function toContact(
  move: CreditedMove,
  companies: Map<number, CrmCompany>,
): Contact {
  const company = companies.get(move.leadId);
  return {
    at: move.at.toISOString(),
    company: company?.name ?? `#${move.leadId}`,
    hasLog: move.hasLog,
    leadId: move.leadId,
    stageName: company?.stageName ?? null,
  };
}

const byId = (snapshot: CrmSnapshot) =>
  new Map(snapshot.companies.map((company) => [company.id, company]));

const newestFirst = (a: { at: string }, b: { at: string }) =>
  b.at.localeCompare(a.at);

/** One member's tally for the current campaign, month by month. */
function tally(
  person: OutreachPerson,
  contacts: CreditedMove[],
  months: string[],
  snapshot: CrmSnapshot,
) {
  const { ids, state } = accountsOf(person, snapshot);
  const own = contacts.filter(
    (move) => move.odooUserId !== null && ids.has(move.odooUserId),
  );
  return {
    account: state,
    months: months.map((key) => ({
      contacts: own.filter((move) => monthKey(move.at) === key).length,
      due: isDue(key, person.joinedAt),
      key,
    })),
    own,
    total: own.length,
    withLog: own.filter((move) => move.hasLog).length,
  };
}

export function buildMemberOutreach(
  snapshot: CrmSnapshot,
  person: OutreachPerson,
  /** The current campaign first. Contacts are listed from all of them. */
  campaigns: [OutreachCampaign, ...OutreachCampaign[]],
  now: Date,
) {
  const [current, ...earlier] = campaigns;
  const companies = byId(snapshot);
  const { own, ...figures } = tally(
    person,
    contactsIn(snapshot, current),
    campaignMonths(current, now),
    snapshot,
  );
  const { ids } = accountsOf(person, snapshot);
  const before = earlier.flatMap((campaign) =>
    contactsIn(snapshot, campaign).filter(
      (move) => move.odooUserId !== null && ids.has(move.odooUserId),
    ),
  );
  return {
    ...figures,
    contacts: [...own, ...before]
      .map((move) => toContact(move, companies))
      .sort(newestFirst),
    fetchedAt: snapshot.fetchedAt.toISOString(),
    target: MONTHLY_TARGET,
  };
}

export function buildOutreachReport(
  snapshot: CrmSnapshot,
  roster: OutreachPerson[],
  campaign: OutreachCampaign,
  now: Date,
) {
  const companies = byId(snapshot);
  const months = campaignMonths(campaign, now);
  const contacts = contactsIn(snapshot, campaign);

  const credited = new Map<CreditedMove, OutreachPerson>();
  const members = roster.map((person) => {
    const { own, ...figures } = tally(person, contacts, months, snapshot);
    for (const move of own) credited.set(move, person);
    return {
      ...figures,
      name: person.name,
      surnames: person.surnames,
      userId: person.userId,
    };
  });
  members.sort(
    (a, b) =>
      b.total - a.total ||
      a.surnames.localeCompare(b.surnames, "ca") ||
      a.name.localeCompare(b.name, "ca"),
  );

  const outcomes = new Map<number, { name: string; count: number }>();
  for (const move of contacts) {
    const company = companies.get(move.leadId);
    if (!company) continue;
    const row = outcomes.get(company.stageId);
    if (row) row.count += 1;
    else outcomes.set(company.stageId, { count: 1, name: company.stageName });
  }

  const waiting = snapshot.companies.filter(
    (company) => company.active && company.stageId === PROSPECT_STAGE_ID,
  );
  const reachable = waiting.filter((c) => c.hasPhone || c.hasEmail);

  return {
    campaign: { id: campaign.id, label: campaign.label },
    contacts: contacts
      .map((move) => {
        const person = credited.get(move);
        return {
          ...toContact(move, companies),
          member: person
            ? {
                name: `${person.name} ${person.surnames}`.trim(),
                userId: person.userId,
              }
            : null,
          shared: move.odooUserId === SHARED_ODOO_USER_ID,
        };
      })
      .sort(newestFirst),
    fetchedAt: snapshot.fetchedAt.toISOString(),
    members,
    months: months.map((key) => ({
      contacts: contacts.filter((move) => monthKey(move.at) === key).length,
      key,
      /** What the month asks of everyone who owes it. */
      target:
        roster.filter((person) => isDue(key, person.joinedAt)).length *
        MONTHLY_TARGET,
    })),
    outcomes: [...outcomes]
      .sort(([a], [b]) => stageRank(a) - stageRank(b))
      .map(([stageId, row]) => ({ stageId, ...row })),
    target: MONTHLY_TARGET,
    waiting: {
      companies: reachable
        .map(({ hasEmail, hasPhone, id, name, ownerName }) => ({
          hasEmail,
          hasPhone,
          leadId: id,
          name,
          ownerName,
        }))
        .sort((a, b) => a.name.localeCompare(b.name, "ca")),
      unreachable: waiting.length - reachable.length,
    },
  };
}
