import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { OutreachPerson } from "@repo/db/repositories";

import {
  buildMemberOutreach,
  buildOutreachReport,
  campaignMonths,
  isDue,
  monthKey,
  SHARED_ODOO_USER_ID,
  type CrmMove,
  type CrmSnapshot,
  type OutreachCampaign,
} from "./outreach";

const NOW = new Date("2026-12-17T10:00:00Z");
const PROSPECT = 44;
const CONTACTED = 45;
const NOT_INTERESTED = 54;

const campaign: OutreachCampaign = {
  id: "c-26",
  label: "curs 2026-2027",
  startsAt: new Date("2026-09-01T00:00:00Z"),
  endsAt: new Date("2027-09-01T00:00:00Z"),
};
const previous: OutreachCampaign = {
  id: "c-25",
  label: "curs 2025-2026",
  startsAt: new Date("2025-09-01T00:00:00Z"),
  endsAt: new Date("2026-09-01T00:00:00Z"),
};

function person(
  userId: string,
  overrides: Partial<OutreachPerson> = {},
): OutreachPerson {
  return {
    emails: [`${userId}@example.com`],
    joinedAt: new Date("2026-09-10T00:00:00Z"),
    name: userId,
    surnames: "Cognom",
    userId,
    ...overrides,
  };
}

function move(
  leadId: number,
  at: string,
  odooUserId: number | null,
  from = PROSPECT,
  to = CONTACTED,
): CrmMove {
  return { at: new Date(at), from, leadId, odooUserId, to };
}

function company(id: number, overrides = {}) {
  return {
    active: true,
    hasEmail: true,
    hasPhone: true,
    id,
    name: `company ${id}`,
    ownerName: null,
    stageId: CONTACTED,
    stageName: "Contactats",
    ...overrides,
  };
}

function snapshot(overrides: Partial<CrmSnapshot> = {}): CrmSnapshot {
  return {
    accounts: [
      { emails: ["anna@example.com"], id: 7, portal: false },
      { emails: ["marc@example.com"], id: 8, portal: false },
    ],
    companies: [company(1), company(2), company(3)],
    fetchedAt: NOW,
    logs: [],
    moves: [],
    ...overrides,
  };
}

const report = (crm: CrmSnapshot, roster: OutreachPerson[]) =>
  buildOutreachReport(crm, roster, campaign, NOW);

describe("months", () => {
  it("files a contact under the month it was in Madrid, not in UTC", () => {
    assert.equal(monthKey(new Date("2026-09-30T22:30:00Z")), "2026-10");
    assert.equal(monthKey(new Date("2026-12-31T23:30:00Z")), "2027-01");
  });

  it("runs from the campaign's start to today, across a new year", () => {
    assert.deepEqual(campaignMonths(campaign, new Date("2027-02-01T12:00Z")), [
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
      "2027-01",
      "2027-02",
    ]);
  });

  it("stops at the campaign's end once it is over", () => {
    const months = campaignMonths(previous, NOW);
    assert.equal(months.at(-1), "2026-09");
  });

  it("asks nothing of the joining month, earlier months, or summer", () => {
    const joined = new Date("2026-10-21T10:00:00Z");
    assert.equal(isDue("2026-09", joined), false);
    assert.equal(isDue("2026-10", joined), false);
    assert.equal(isDue("2026-11", joined), true);
    assert.equal(isDue("2027-06", joined), true);
    assert.equal(isDue("2027-07", joined), false);
    assert.equal(isDue("2027-08", joined), false);
    assert.equal(isDue("2026-11", null), false);
  });
});

describe("what counts as a contact", () => {
  it("credits a company once, whatever stages it goes through after", () => {
    const result = report(
      snapshot({
        moves: [
          move(1, "2026-10-05T10:00:00Z", 7),
          move(1, "2026-11-03T10:00:00Z", 8, CONTACTED, NOT_INTERESTED),
        ],
      }),
      [person("anna"), person("marc")],
    );
    assert.equal(result.contacts.length, 1);
    assert.equal(result.contacts[0]!.member?.userId, "anna");
  });

  it("undoes a contact sent back to prospects, and credits the next one", () => {
    const back = move(1, "2026-10-06T10:00:00Z", 2, CONTACTED, PROSPECT);
    const undone = [move(1, "2026-10-05T10:00:00Z", 7), back];
    const roster = [person("anna"), person("marc")];
    assert.equal(
      report(snapshot({ moves: undone }), roster).contacts.length,
      0,
    );

    const again = report(
      snapshot({ moves: [...undone, move(1, "2026-11-03T10:00:00Z", 8)] }),
      roster,
    );
    assert.equal(again.contacts.length, 1);
    assert.equal(again.contacts[0]!.member?.userId, "marc");
  });

  it("ignores later stages and the yearly reset back to prospects", () => {
    const result = report(
      snapshot({
        moves: [
          move(1, "2026-09-14T10:00:00Z", 7, CONTACTED, PROSPECT),
          move(2, "2026-10-01T10:00:00Z", 7, CONTACTED, NOT_INTERESTED),
        ],
      }),
      [person("anna")],
    );
    assert.equal(result.contacts.length, 0);
  });

  it("counts the same company again in the next campaign", () => {
    const crm = snapshot({
      moves: [
        move(1, "2025-11-05T10:00:00Z", 8),
        move(1, "2026-09-14T10:00:00Z", 2, CONTACTED, PROSPECT),
        move(1, "2026-10-05T10:00:00Z", 7),
      ],
    });
    assert.equal(report(crm, [person("anna")]).members[0]!.total, 1);
  });

  it("credits nobody for the shared login, even if a member's email is on it", () => {
    const result = report(
      snapshot({
        accounts: [
          {
            emails: ["anna@example.com"],
            id: SHARED_ODOO_USER_ID,
            portal: false,
          },
        ],
        moves: [move(1, "2026-10-05T10:00:00Z", SHARED_ODOO_USER_ID)],
      }),
      [person("anna")],
    );

    assert.equal(result.members[0]!.total, 0);
    assert.equal(result.members[0]!.account, "none");
    assert.equal(result.contacts[0]!.shared, true);
    assert.equal(result.contacts[0]!.member, null);
  });

  it("leaves a contact by an unknown author uncredited, not credited to someone", () => {
    const result = report(
      snapshot({ moves: [move(1, "2026-10-05T10:00:00Z", null)] }),
      [person("anna")],
    );
    assert.equal(result.contacts[0]!.member, null);
    assert.equal(result.contacts[0]!.shared, false);
    assert.equal(result.members[0]!.total, 0);
  });

  it("flags a log only when the same person wrote it this campaign", () => {
    const moves = [1, 2, 3].map((id) => move(id, "2026-10-05T10:00:00Z", 7));
    const log = (leadId: number, at: string, odooUserId: number) => ({
      at: new Date(at),
      leadId,
      odooUserId,
    });
    const result = report(
      snapshot({
        logs: [
          log(1, "2026-10-06T10:00:00Z", 7),
          log(2, "2026-10-06T10:00:00Z", 8),
          log(3, "2026-03-06T10:00:00Z", 7),
        ],
        moves,
      }),
      [person("anna")],
    );
    assert.equal(result.members[0]!.withLog, 1);
  });
});

describe("report", () => {
  it("tells no account apart from a portal one", () => {
    const result = report(
      snapshot({
        accounts: [
          { emails: ["anna@example.com"], id: 7, portal: false },
          { emails: ["marc@example.com"], id: 8, portal: true },
        ],
      }),
      [person("anna"), person("marc"), person("pol")],
    );
    assert.deepEqual(
      Object.fromEntries(result.members.map((m) => [m.userId, m.account])),
      { anna: "ok", marc: "portal", pol: "none" },
    );
  });

  it("sums the monthly target over the members who owe it", () => {
    const result = report(snapshot(), [
      person("anna"),
      person("marc", { joinedAt: new Date("2026-10-21T10:00:00Z") }),
    ]);
    assert.deepEqual(
      result.months.map((month) => [month.key, month.target]),
      [
        ["2026-09", 0],
        ["2026-10", 5],
        ["2026-11", 10],
        ["2026-12", 10],
      ],
    );
  });

  it("lists as waiting only active prospects somebody could reach", () => {
    const prospect = { stageId: PROSPECT, stageName: "Prospectes" };
    const result = report(
      snapshot({
        companies: [
          company(1, prospect),
          company(2, { ...prospect, active: false }),
          company(3, { ...prospect, hasEmail: false, hasPhone: false }),
          company(4),
        ],
      }),
      [person("anna")],
    );
    assert.deepEqual(
      result.waiting.companies.map((row) => row.leadId),
      [1],
    );
    assert.equal(result.waiting.unreachable, 1);
  });

  it("keeps a contact whose company was deleted in Odoo", () => {
    const result = report(
      snapshot({ companies: [], moves: [move(9, "2026-10-05T10:00:00Z", 7)] }),
      [person("anna")],
    );
    assert.equal(result.members[0]!.total, 1);
    assert.equal(result.contacts[0]!.company, "#9");
    assert.equal(result.contacts[0]!.stageName, null);
  });
});

describe("one member", () => {
  it("tallies the current campaign but lists earlier contacts too", () => {
    const result = buildMemberOutreach(
      snapshot({
        moves: [
          move(2, "2025-11-05T10:00:00Z", 7),
          move(1, "2026-10-05T10:00:00Z", 7),
          move(3, "2026-10-05T10:00:00Z", 8),
        ],
      }),
      person("anna"),
      [campaign, previous],
      NOW,
    );
    assert.equal(result.total, 1);
    assert.deepEqual(
      result.contacts.map((row) => row.leadId),
      [1, 2],
    );
    assert.deepEqual(
      result.months.map((month) => [month.key, month.contacts, month.due]),
      [
        ["2026-09", 0, false],
        ["2026-10", 1, true],
        ["2026-11", 0, true],
        ["2026-12", 0, true],
      ],
    );
  });
});
