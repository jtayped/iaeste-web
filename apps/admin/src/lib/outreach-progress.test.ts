import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { MemberOutreach } from "./analytics";
import { outreachProgress } from "./outreach-progress";

/** One entry per month: companies contacted, or null for a month off. */
function progress(...counts: (number | null)[]) {
  const months = counts.map((contacts, index) => ({
    contacts: contacts ?? 0,
    due: contacts !== null,
    key: `2027-0${index + 1}`,
  }));
  const outreach: MemberOutreach = {
    account: "ok",
    contacts: [],
    fetchedAt: "2027-01-01T00:00:00Z",
    months,
    stale: false,
    target: 5,
    total: months.reduce((sum, month) => sum + month.contacts, 0),
    withLog: 0,
  };
  return outreachProgress(outreach);
}

const longest = (result: ReturnType<typeof progress>) =>
  result.milestones.find((row) => row.label === "3 mesos seguits")!.value;

describe("streak", () => {
  it("does not break on the month still running", () => {
    assert.equal(progress(5, 6, 2).streak, 2);
    assert.equal(progress(5, 6, 5).streak, 3);
  });

  it("breaks on a finished month that fell short", () => {
    const result = progress(5, 5, 5, 4, 5);
    assert.equal(result.streak, 1);
    assert.equal(longest(result), 3);
  });

  it("carries over a month that asked for nothing", () => {
    assert.equal(progress(5, null, 5).streak, 2);
  });
});

describe("best month", () => {
  it("is the one with most companies, and none when there are none", () => {
    assert.equal(progress(2, 9, 3).best?.key, "2027-02");
    assert.equal(progress(0, 0).best, null);
  });
});
