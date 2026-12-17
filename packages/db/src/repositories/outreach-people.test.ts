import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import type { Database } from "../client";
import { memberProfile } from "../schema/member-profile";
import { userEmail } from "../schema/user-email";
import { closeTestDb, getTestDb, truncateAll } from "../test-support/db";
import { createTestCampaign, createTestUser } from "../test-support/fixtures";
import { createMembershipRepository } from "./memberships";
import { createOutreachPeopleRepository } from "./outreach-people";

describe("outreach people repository", () => {
  let db: Database;

  before(async () => {
    db = await getTestDb();
  });
  beforeEach(async () => {
    await truncateAll(db);
  });
  after(async () => {
    await closeTestDb();
  });

  async function person(email: string) {
    const row = await createTestUser(db, { email });
    await db.insert(memberProfile).values({
      userId: row.id,
      name: "Joana",
      surnames: "Serra",
      phoneE164: "+34600111222",
      phoneDisplay: "600 111 222",
      degree: "grau en informàtica (lleida)",
      studyYear: 3,
    });
    return row;
  }

  it("lists only the campaign's active members, with every address", async () => {
    const memberships = createMembershipRepository(db);
    const campaign = await createTestCampaign(db);
    const past = await createTestCampaign(db);
    const active = await person("joana@alumnes.udl.cat");
    const gone = await person("gone@alumnes.udl.cat");
    const old = await person("old@alumnes.udl.cat");
    await db.insert(userEmail).values({
      userId: active.id,
      email: "joana@example.com",
      kind: "personal",
    });

    const join = (userId: string, campaignId: string) =>
      memberships.join({ userId, campaignId, source: "registration" });
    await join(active.id, campaign.id);
    await memberships.leave((await join(gone.id, campaign.id)).id);
    await join(old.id, past.id);

    const roster = await createOutreachPeopleRepository(db).roster(campaign.id);

    assert.deepEqual(
      roster.map((row) => row.userId),
      [active.id],
    );
    assert.deepEqual(roster[0]!.emails.sort(), [
      "joana@alumnes.udl.cat",
      "joana@example.com",
    ]);
    assert.ok(roster[0]!.joinedAt instanceof Date);
  });

  it("reads one person who is not in the campaign, without a join date", async () => {
    const campaign = await createTestCampaign(db);
    const someone = await person("past@alumnes.udl.cat");
    const people = createOutreachPeopleRepository(db);

    assert.equal(
      (await people.person(campaign.id, someone.id))?.joinedAt,
      null,
    );
    assert.equal(await people.person(campaign.id, "nobody"), undefined);
  });
});
