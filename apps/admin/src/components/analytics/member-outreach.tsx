import { Section, SectionNote } from "@/components/admin/detail-panel";
import { ContactsSheet } from "@/components/analytics/contacts-sheet";
import { ContactsTable } from "@/components/analytics/contacts-table";
import { MonthCount } from "@/components/analytics/month-count";
import {
  formatCount,
  formatMonthKey,
  type MemberOutreach,
  type OutreachAccount,
  type OutreachResult,
} from "@/lib/analytics";

/** Rows shown on the page itself; the rest wait in the sheet. */
const LATEST = 5;

function accountNote(account: OutreachAccount, own: boolean): string | null {
  if (account === "ok") return null;
  if (account === "portal") {
    return own
      ? "el teu compte d'odoo no té accés al crm. demana a una persona administradora que el passi a usuari intern."
      : "el seu compte d'odoo no té accés al crm. cal passar-lo a usuari intern des d'odoo.";
  }
  return own
    ? "no trobem cap compte d'odoo amb els teus correus, i sense compte no et podem comptar res. demana'l a una persona administradora."
    : "no té cap compte d'odoo amb els correus que tenim, així que no se li pot comptar res.";
}

function Figures({ outreach }: { outreach: MemberOutreach }) {
  const { months, target, total, withLog } = outreach;
  return (
    <div className="rounded-lg border border-border p-4">
      <p className="text-sm">
        <span className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatCount(total)}
        </span>{" "}
        <span className="text-muted-foreground">
          aquest curs, {formatCount(withLog)} amb nota
        </span>
      </p>
      <dl className="mt-4 grid grid-cols-4 gap-x-3 gap-y-4 sm:grid-cols-6">
        {months.map((month) => (
          <div key={month.key}>
            <dt className="text-xs text-muted-foreground">
              {formatMonthKey(month.key)}
            </dt>
            <dd className="mt-1 text-sm">
              <MonthCount month={month} target={target} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function AccountNote({
  account,
  own,
}: {
  account: OutreachAccount;
  own: boolean;
}) {
  const note = accountNote(account, own);
  return note ? (
    <p className="max-w-[72ch] text-sm text-[var(--warning-soft-foreground)]">
      {note}
    </p>
  ) : null;
}

/** The months, the latest companies, and the way to the rest of them. */
export function Contacts({ outreach }: { outreach: MemberOutreach }) {
  const { contacts } = outreach;
  return (
    <Section title="empreses contactades">
      <Figures outreach={outreach} />
      {contacts.length > 0 ? (
        <ContactsTable contacts={contacts.slice(0, LATEST)} />
      ) : null}
      {contacts.length > LATEST ? <ContactsSheet contacts={contacts} /> : null}
    </Section>
  );
}

/**
 * One person's company contacts on their fitxa. It is one block of a page
 * about something else, so Odoo being down costs a line of text here, never
 * the page.
 */
export function MemberOutreachSection({
  result,
}: {
  result: OutreachResult<MemberOutreach>;
}) {
  // No current campaign, or a viewer who may not see this: nothing to say.
  if (result.status === "notFound" || result.status === "forbidden") {
    return null;
  }
  if (result.status !== "ok") {
    return (
      <Section title="empreses contactades">
        <SectionNote>
          {result.status === "unavailable"
            ? "odoo no respon ara mateix, i aquesta part surt d'allà. torna-ho a provar d'aquí a una estona."
            : `no s'ha pogut carregar: ${result.message}.`}
        </SectionNote>
      </Section>
    );
  }
  return (
    <>
      <AccountNote account={result.data.account} own={false} />
      <Contacts outreach={result.data} />
    </>
  );
}
