import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import type { Database } from "@repo/db/client";
import {
  createCampaignRepository,
  createMembershipRepository,
} from "@repo/db/repositories";
import { memberProfile } from "@repo/db/schema";
import { closeTestDb, getTestDb, truncateAll } from "@repo/db/test-support";
import {
  createTestCampaign,
  createTestUser,
} from "@repo/db/test-support/fixtures";

import { createApp } from "../app";
import { OdooError, OdooNotConfiguredError } from "../lib/odoo";
import type { CrmSnapshot } from "../lib/outreach";
import type { OutreachService } from "../services/outreach-service";
import {
  createRegistrationServiceStub,
  createStubAuth,
  quietLogger,
} from "../test-support/app";

const REPORT = "/v1/admin/analytics/outreach";
const OWN = "/v1/admin/profile/outreach";

type Body = {
  error: { code: string; message: string };
  members: { userId: string; total: number }[];
  total: number;
  stale: boolean;
  contacts: { company: string }[];
};

describe("outreach routes", () => {
  let db: Database;
  let anna: string;
  let marc: string;

  before(async () => {
    db = await getTestDb();
  });
  after(async () => {
    await closeTestDb();
  });

  async function member(email: string, campaignId: string) {
    const row = await createTestUser(db, { email });
    await db.insert(memberProfile).values({
      userId: row.id,
      name: "Nom",
      surnames: "Cognoms",
      phoneE164: "+34600111222",
      phoneDisplay: "600 111 222",
      degree: "grau en informàtica (lleida)",
      studyYear: 3,
    });
    await createMembershipRepository(db).join({
      userId: row.id,
      campaignId,
      source: "registration",
    });
    return row.id;
  }

  beforeEach(async () => {
    await truncateAll(db);
    // Spans today, whenever the suite runs.
    const campaign = await createTestCampaign(db, {
      membershipStartsAt: new Date(Date.now() - 30 * 86_400_000),
      membershipEndsAt: new Date(Date.now() + 30 * 86_400_000),
    });
    await createCampaignRepository(db).setCurrent(campaign.id);
    anna = await member("anna@example.com", campaign.id);
    marc = await member("marc@example.com", campaign.id);
  });

  const snapshot = (): CrmSnapshot => ({
    accounts: [{ emails: ["anna@example.com"], id: 7, portal: false }],
    companies: [],
    fetchedAt: new Date(),
    logs: [],
    moves: [{ at: new Date(), from: 44, leadId: 1, odooUserId: 7, to: 45 }],
  });

  async function get(
    path: string,
    opts: {
      role?: "member" | "admin";
      userId?: string;
      signedOut?: boolean;
      read?: OutreachService["snapshot"];
    } = {},
  ) {
    const response = await createApp({
      auth: createStubAuth(
        opts.signedOut
          ? null
          : { id: opts.userId ?? anna, role: opts.role ?? "admin" },
      ),
      db,
      hasMemberProfile: async () => true,
      logger: quietLogger,
      outreach: {
        snapshot:
          opts.read ?? (async () => ({ snapshot: snapshot(), stale: false })),
      },
      registrationService: createRegistrationServiceStub(),
    }).request(path);
    const raw = await response.text();
    return {
      body: JSON.parse(raw) as Body,
      raw,
      status: response.status,
    };
  }

  it("reports every current member, including the ones at zero", async () => {
    const { body, status } = await get(REPORT);
    assert.equal(status, 200);
    assert.deepEqual(
      body.members.map((row) => [row.userId, row.total]),
      [
        [anna, 1],
        [marc, 0],
      ],
    );
  });

  it("gives an admin any member's contacts", async () => {
    const { body } = await get(`/v1/admin/members/${anna}/outreach`, {
      userId: marc,
    });
    assert.equal(body.total, 1);
    const missing = await get("/v1/admin/members/nobody/outreach");
    assert.equal(missing.status, 404);
  });

  it("gives a member their own contacts and nobody else's", async () => {
    const own = await get(OWN, { role: "member", userId: anna });
    assert.equal(own.status, 200);
    assert.equal(own.body.total, 1);

    const other = await get(OWN, { role: "member", userId: marc });
    assert.equal(other.body.total, 0);
    assert.deepEqual(other.body.contacts, []);

    for (const path of [REPORT, `/v1/admin/members/${anna}/outreach`]) {
      const denied = await get(path, { role: "member", userId: marc });
      assert.equal(denied.status, 403);
      assert.equal(denied.body.error.code, "FORBIDDEN");
    }
  });

  it("requires a session", async () => {
    for (const path of [REPORT, OWN]) {
      assert.equal((await get(path, { signedOut: true })).status, 401);
    }
  });

  it("answers 404 when no campaign is current", async () => {
    await truncateAll(db);
    assert.equal((await get(REPORT)).status, 404);
  });

  it("passes the stale flag through", async () => {
    const { body } = await get(REPORT, {
      read: async () => ({ snapshot: snapshot(), stale: true }),
    });
    assert.equal(body.stale, true);
  });

  it("reports Odoo being unset or down as a 503 that leaks nothing", async () => {
    const unset = await get(REPORT, {
      read: async () => {
        throw new OdooNotConfiguredError();
      },
    });
    assert.equal(unset.status, 503);
    assert.match(unset.body.error.message, /not configured/);

    const down = await get(OWN, {
      read: async () => {
        throw new OdooError("Traceback: /home/odoo/src", 403, "AccessError");
      },
    });
    assert.equal(down.status, 503);
    assert.equal(down.body.error.code, "UPSTREAM_UNAVAILABLE");
    assert.doesNotMatch(down.raw, /Traceback|home\/odoo|AccessError/);
  });

  it("still surfaces an unexpected failure as a 500", async () => {
    const { status } = await get(REPORT, {
      read: async () => {
        throw new TypeError("a genuine bug");
      },
    });
    assert.equal(status, 500);
  });
});
