import { and, eq, inArray, isNotNull, type SQL } from "drizzle-orm";

import type { Db } from "../client";
import { user } from "../schema/auth";
import { memberProfile } from "../schema/member-profile";
import { membership } from "../schema/membership";
import { userEmail } from "../schema/user-email";

/** A person as the outreach report needs them: who, since when, which inboxes. */
export interface OutreachPerson {
  userId: string;
  name: string;
  surnames: string;
  /** Every address we hold, lowercase. Matches them to their Odoo account. */
  emails: string[];
  /** When they joined the campaign, or null if they are not active in it. */
  joinedAt: Date | null;
}

export function createOutreachPeopleRepository(db: Db) {
  async function read(
    campaignId: string,
    where: SQL | undefined,
  ): Promise<OutreachPerson[]> {
    const people = await db
      .select({
        userId: user.id,
        name: memberProfile.name,
        surnames: memberProfile.surnames,
        email: user.email,
        joinedAt: membership.joinedAt,
      })
      .from(memberProfile)
      .innerJoin(user, eq(user.id, memberProfile.userId))
      .leftJoin(
        membership,
        and(
          eq(membership.userId, user.id),
          eq(membership.campaignId, campaignId),
          eq(membership.status, "active"),
        ),
      )
      .where(where);
    if (people.length === 0) return [];

    const addresses = await db
      .select({ userId: userEmail.userId, email: userEmail.email })
      .from(userEmail)
      .where(
        inArray(
          userEmail.userId,
          people.map((person) => person.userId),
        ),
      );

    return people.map(({ email, ...person }) => ({
      ...person,
      emails: [
        ...new Set(
          [
            email,
            ...addresses
              .filter((row) => row.userId === person.userId)
              .map((row) => row.email),
          ].map((address) => address.toLowerCase()),
        ),
      ],
    }));
  }

  return {
    /** The campaign's active members. */
    async roster(campaignId: string) {
      return read(campaignId, isNotNull(membership.id));
    },

    /** One person, whether or not they are active in the campaign. */
    async person(campaignId: string, userId: string) {
      const [row] = await read(campaignId, eq(user.id, userId));
      return row;
    },
  };
}
