import { Section, SectionNote } from "@/components/admin/detail-panel";
import { ContactsTable } from "@/components/analytics/contacts-table";
import { MonthCount } from "@/components/analytics/month-count";
import {
  formatCount,
  formatMonthKey,
  type MemberOutreach,
  type OutreachAccount,
  type OutreachResult,
} from "@/lib/analytics";

function accountNote(account: OutreachAccount, own: boolean): string | null {
  if (account === "ok") return null;
  if (account === "portal") {
    return own
      ? "el teu compte d'odoo és de tipus portal i no deixa obrir el crm. demana a una persona administradora que el canviï."
      : "té un compte d'odoo de tipus portal, que no deixa obrir el crm. cal canviar-lo des d'odoo.";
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
          aquest curs, {formatCount(withLog)} amb nota. l&apos;objectiu és{" "}
          {target} al mes.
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

/**
 * One person's company contacts, on their fitxa (`own={false}`) and on their
 * own profile. It is one block of a page about something else, so Odoo being
 * down costs a line of text here, never the page.
 */
export function MemberOutreachSection({
  result,
  own,
}: {
  result: OutreachResult<MemberOutreach>;
  own: boolean;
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

  const outreach = result.data;
  const note = accountNote(outreach.account, own);
  return (
    <Section
      title="empreses contactades"
      description={
        own
          ? "les empreses que has tret de «Prospectes» a odoo amb el teu compte. només ho veieu tu i les persones administradores."
          : "les empreses que ha tret de «Prospectes» a odoo amb el seu compte. els mesos són d'aquest curs; la llista inclou els anteriors."
      }
    >
      {note ? (
        <p className="max-w-[72ch] text-sm text-[var(--warning-soft-foreground)]">
          {note}
        </p>
      ) : null}
      <Figures outreach={outreach} />
      {outreach.contacts.length > 0 ? (
        <ContactsTable contacts={outreach.contacts} />
      ) : null}
    </Section>
  );
}
