import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseOdooDatetime, stageRank } from "./crm-stages";

describe("stageRank", () => {
  it("puts both drop-out stages after the won one, and unknown ones last", () => {
    const ids = [99, 47, 8, 54, 44];
    assert.deepEqual(
      ids.sort((a, b) => stageRank(a) - stageRank(b)),
      [44, 8, 54, 47, 99],
    );
  });
});

describe("parseOdooDatetime", () => {
  it("reads Odoo's naive datetimes as UTC", () => {
    // `new Date("2026-03-19 15:10:47")` is local, an hour off in Madrid.
    assert.equal(
      parseOdooDatetime("2026-03-19 15:10:47")?.toISOString(),
      "2026-03-19T15:10:47.000Z",
    );
  });

  it("returns null for garbage", () => {
    assert.equal(parseOdooDatetime("not a date"), null);
  });
});
