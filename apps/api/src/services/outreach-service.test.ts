import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { OdooError, type OdooClient } from "../lib/odoo";
import { createOutreachService, OUTREACH_TTL_MS } from "./outreach-service";

const quiet = { error() {} };

/** Answers each read the way Odoo does, `false` for every empty field. */
function fakeOdoo(overrides: Record<string, unknown[]> = {}) {
  const calls: string[] = [];
  let failing = false;
  const rows: Record<string, unknown[]> = {
    "crm.lead": [
      {
        active: true,
        email_from: false,
        id: 1,
        name: "Oportunitat",
        partner_name: false,
        phone: "973 000 000",
        stage_id: [45, "Contactats"],
        user_id: false,
      },
    ],
    "mail.message": [
      {
        author_id: [70, "Anna"],
        date: "2026-10-05 10:00:00",
        id: 500,
        res_id: 1,
      },
    ],
    "mail.tracking.value": [
      {
        id: 9,
        mail_message_id: [500, "message"],
        new_value_integer: 45,
        old_value_integer: 44,
      },
    ],
    "res.users": [
      {
        active: true,
        email: false,
        id: 7,
        login: "Anna@Example.com",
        partner_id: [70, "Anna"],
        share: false,
      },
    ],
    ...overrides,
  };
  const client: OdooClient = {
    searchCount: async () => 0,
    searchRead: async <T>(model: string) => {
      calls.push(model);
      if (failing) throw new OdooError("down", 0);
      return rows[model] as T[];
    },
  };
  return { calls, client, fail: () => (failing = true) };
}

describe("outreach service", () => {
  it("joins a stage change to its author's Odoo user", async () => {
    const service = createOutreachService({ odoo: fakeOdoo().client });
    const { snapshot } = await service.snapshot();

    assert.deepEqual(snapshot.moves, [
      {
        at: new Date("2026-10-05T10:00:00Z"),
        from: 44,
        leadId: 1,
        odooUserId: 7,
        to: 45,
      },
    ]);
    assert.deepEqual(snapshot.accounts, [
      { emails: ["anna@example.com"], id: 7, portal: false },
    ]);
    assert.equal(snapshot.companies[0]!.name, "Oportunitat");
    assert.equal(snapshot.companies[0]!.hasEmail, false);
    assert.equal(snapshot.companies[0]!.hasPhone, true);
  });

  it("caches, then falls back to the last copy when Odoo goes down", async () => {
    let now = 0;
    const odoo = fakeOdoo();
    const service = createOutreachService({
      logger: quiet,
      now: () => now,
      odoo: odoo.client,
    });
    await service.snapshot();
    const reads = odoo.calls.length;
    await service.snapshot();
    assert.equal(odoo.calls.length, reads);

    odoo.fail();
    now = OUTREACH_TTL_MS + 1;
    const { snapshot, stale } = await service.snapshot();
    assert.equal(stale, true);
    assert.equal(snapshot.moves.length, 1);
  });

  it("throws when Odoo is down and nothing is cached", async () => {
    const odoo = fakeOdoo();
    odoo.fail();
    const service = createOutreachService({ logger: quiet, odoo: odoo.client });
    await assert.rejects(service.snapshot(), OdooError);
  });
});
