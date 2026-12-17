import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  barWidthPercent,
  formatCount,
  formatMonthKey,
  MIN_BAR_PERCENT,
  monthState,
  odooLeadUrl,
  rosterSummary,
  uncredited,
} from "./analytics";

describe("formatting", () => {
  it("groups thousands with a full stop", () => {
    assert.equal(formatCount(1149), "1.149");
    assert.equal(formatCount(0), "0");
    assert.equal(formatCount(1234567), "1.234.567");
  });

  it("names a month from its key", () => {
    assert.equal(formatMonthKey("2026-09"), "set");
    assert.equal(formatMonthKey("2027-01"), "gen");
  });

  it("links to a lead without doubling the slash", () => {
    assert.equal(
      odooLeadUrl("https://example.odoo.com/", 7),
      "https://example.odoo.com/odoo/crm/7",
    );
  });
});

describe("barWidthPercent", () => {
  it("keeps one company out of 185 visible, and zero empty", () => {
    assert.equal(barWidthPercent(1, 185), MIN_BAR_PERCENT);
    assert.equal(barWidthPercent(0, 185), 0);
    assert.equal(barWidthPercent(3, 0), 0);
  });

  it("never overflows the track when a month beats its target", () => {
    assert.equal(barWidthPercent(200, 185), 100);
  });
});

describe("monthState", () => {
  it("never calls a month that asked nothing a missed one", () => {
    assert.equal(monthState({ contacts: 0, due: false }, 5), "free");
    assert.equal(monthState({ contacts: 0, due: true }, 5), "short");
    assert.equal(monthState({ contacts: 4, due: true }, 5), "short");
    assert.equal(monthState({ contacts: 5, due: true }, 5), "met");
    assert.equal(monthState({ contacts: 6, due: false }, 5), "met");
  });
});

describe("summaries", () => {
  it("counts who took part and who cannot", () => {
    assert.deepEqual(
      rosterSummary([
        { account: "ok", total: 3 },
        { account: "ok", total: 0 },
        { account: "portal", total: 0 },
        { account: "none", total: 0 },
      ]),
      { contacting: 1, members: 4, noAccount: 1, portal: 1 },
    );
  });

  it("splits the contacts that count for nobody by why", () => {
    const member = { name: "Anna", userId: "anna" };
    assert.deepEqual(
      uncredited([
        { member, shared: false },
        { member: null, shared: true },
        { member: null, shared: false },
      ]),
      { other: 1, shared: 1 },
    );
  });
});
