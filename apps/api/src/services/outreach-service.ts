import { parseOdooDatetime } from "../lib/crm-stages";
import {
  createOdooClient,
  many2oneId,
  many2oneLabel,
  OdooError,
  type OdooClient,
} from "../lib/odoo";
import type { CrmSnapshot } from "../lib/outreach";
import { createTtlCache } from "../lib/ttl-cache";

/** Short enough that a company moved in Odoo shows up while you watch. */
export const OUTREACH_TTL_MS = 5 * 60_000;

/**
 * Ceiling on every read. The database holds about 430 stage moves and 1,200
 * leads. Reaching it throws, because a silently short list would show someone
 * fewer contacts than they made.
 */
const ROW_LIMIT = 10_000;

export interface OutreachService {
  /**
   * The CRM as of at most five minutes ago. With Odoo unreachable it falls
   * back to the last good snapshot and sets `stale`. Throws only when there is
   * nothing to serve.
   */
  snapshot(): Promise<{ snapshot: CrmSnapshot; stale: boolean }>;
}

export interface OutreachServiceDependencies {
  odoo?: OdooClient;
  now?: () => number;
  logger?: Pick<Console, "error">;
}

type Row = Record<string, unknown>;

const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : null;

export function createOutreachService(
  dependencies: OutreachServiceDependencies = {},
): OutreachService {
  // Lazy: `createApp()` runs at module scope and `generate:api` imports it, so
  // resolving the Odoo config here would break that whenever it is unset.
  let client: OdooClient | undefined;
  const odoo = () => dependencies.odoo ?? (client ??= createOdooClient());
  const clock = dependencies.now ?? (() => Date.now());
  const logger = dependencies.logger ?? console;
  const cache = createTtlCache<CrmSnapshot>(OUTREACH_TTL_MS);

  async function readAll(
    model: string,
    domain: unknown[],
    fields: string[],
    order = "id asc",
  ): Promise<Row[]> {
    const rows = await odoo().searchRead<Row>(model, {
      context: { active_test: false },
      domain,
      fields,
      limit: ROW_LIMIT,
      order,
    });
    if (rows.length >= ROW_LIMIT) {
      throw new OdooError(`${model} holds more than ${ROW_LIMIT} rows`, 200);
    }
    return rows;
  }

  async function read(): Promise<CrmSnapshot> {
    // In series: Odoo Online answers 429 to concurrent requests.
    const users = await readAll(
      "res.users",
      [],
      ["login", "email", "share", "active", "partner_id"],
    );
    // Reading this model takes an administrator's key.
    const changes = await readAll(
      "mail.tracking.value",
      [
        ["field_id.name", "=", "stage_id"],
        ["field_id.model", "=", "crm.lead"],
      ],
      ["mail_message_id", "old_value_integer", "new_value_integer"],
    );
    const changeMessages = await readAll(
      "mail.message",
      [["id", "in", changes.map((row) => many2oneId(row.mail_message_id))]],
      ["date", "author_id", "res_id"],
    );
    const logMessages = await readAll(
      "mail.message",
      [
        "&",
        ["model", "=", "crm.lead"],
        "|",
        ["message_type", "in", ["comment", "email", "email_outgoing"]],
        ["mail_activity_type_id", "!=", false],
      ],
      ["date", "author_id", "res_id"],
    );
    const leads = await readAll(
      "crm.lead",
      [],
      [
        "name",
        "partner_name",
        "stage_id",
        "user_id",
        "active",
        "phone",
        "email_from",
      ],
    );

    const userByPartner = new Map(
      users.map((row) => [many2oneId(row.partner_id), row.id as number]),
    );
    const toEvent = (row: Row) => {
      const at = parseOdooDatetime(String(row.date));
      if (!at) return null;
      const author = many2oneId(row.author_id);
      return {
        at,
        leadId: row.res_id as number,
        odooUserId:
          author === null ? null : (userByPartner.get(author) ?? null),
      };
    };
    const messages = new Map(
      changeMessages.map((row) => [row.id as number, toEvent(row)]),
    );

    return {
      accounts: users
        .filter((row) => row.active)
        .map((row) => ({
          emails: [text(row.login), text(row.email)].flatMap((email) =>
            email ? [email.toLowerCase()] : [],
          ),
          id: row.id as number,
          portal: row.share === true,
        })),
      companies: leads.map((row) => ({
        active: row.active === true,
        hasEmail: text(row.email_from) !== null,
        hasPhone: text(row.phone) !== null,
        id: row.id as number,
        name: text(row.partner_name) ?? text(row.name) ?? `#${String(row.id)}`,
        ownerName: many2oneLabel(row.user_id),
        stageId: many2oneId(row.stage_id) ?? 0,
        stageName: many2oneLabel(row.stage_id) ?? "—",
      })),
      fetchedAt: new Date(clock()),
      logs: logMessages.flatMap((row) => toEvent(row) ?? []),
      moves: changes
        .flatMap((row) => {
          const event = messages.get(many2oneId(row.mail_message_id) ?? 0);
          return event
            ? {
                ...event,
                from: row.old_value_integer as number,
                to: row.new_value_integer as number,
              }
            : [];
        })
        .sort((a, b) => a.at.getTime() - b.at.getTime()),
    };
  }

  return {
    async snapshot() {
      const fresh = cache.fresh(clock());
      if (fresh) return { snapshot: fresh.value, stale: false };
      try {
        const snapshot = await cache.loadOnce(read);
        cache.put(snapshot, clock());
        return { snapshot, stale: false };
      } catch (error) {
        const previous = cache.last();
        if (!previous) throw error;
        logger.error("outreach: serving a stale snapshot", error);
        return { snapshot: previous.value, stale: true };
      }
    },
  };
}
