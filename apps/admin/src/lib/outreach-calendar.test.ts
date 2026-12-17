import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { outreachCalendar } from "./outreach-calendar";

const states = (now: string) => {
  const { deadlines, periods } = outreachCalendar("2026-09", [], new Date(now));
  return {
    deadlines: deadlines.map((row) => row.state),
    periods: periods.map((row) => row.state),
  };
};

describe("outreach calendar", () => {
  it("switches period at midnight in Madrid, not in UTC", () => {
    assert.deepEqual(states("2026-12-15T22:30:00Z").periods, [
      "current",
      "next",
      "next",
    ]);
    assert.deepEqual(states("2026-12-15T23:30:00Z").periods, [
      "past",
      "current",
      "next",
    ]);
  });

  it("has no current period in summer", () => {
    assert.deepEqual(states("2027-07-10T10:00:00Z").periods, [
      "past",
      "past",
      "past",
    ]);
  });

  it("counts the days left across a new year", () => {
    const { periods } = outreachCalendar(
      "2026-09",
      [],
      new Date("2026-12-17T10:00:00Z"),
    );
    assert.deepEqual(
      periods.map((row) => [row.label, row.daysLeft]),
      [
        ["1 set – 15 des", null],
        ["16 des – 31 març", 104],
        ["1 abr – 15 juny", null],
      ],
    );
  });

  it("files each contact under the period it was made in", () => {
    const contacts = [
      { at: "2026-12-15T22:30:00Z" },
      { at: "2026-12-15T23:30:00Z" },
      { at: "2027-02-01T10:00:00Z" },
    ];
    const { periods } = outreachCalendar(
      "2026-09",
      contacts,
      new Date("2027-04-02T10:00:00Z"),
    );
    assert.deepEqual(
      periods.map((row) => row.contacts),
      [1, 2, 0],
    );
  });

  it("calls a deadline past only once its exact day can't matter", () => {
    assert.deepEqual(states("2026-12-17T10:00:00Z").deadlines, [
      "current",
      "next",
      "next",
    ]);
    assert.deepEqual(states("2026-12-23T10:00:00Z").deadlines, [
      "past",
      "next",
      "next",
    ]);
  });
});
