import Link from "next/link";

import { Card } from "@repo/ui/card";

import {
  AnalyticsPanel,
  Bar,
  BarRow,
  StatTile,
} from "@/components/analytics/primitives";
import {
  formatCount,
  formatMonthKey,
  rosterSummary,
  uncredited,
  type OutreachReport,
} from "@/lib/analytics";

const INLINE_LINK =
  "rounded-sm text-foreground underline underline-offset-2 ring-ring outline-none hover:text-secondary focus-visible:ring-2";

/** This month against what it asks for, then the campaign as a whole. */
export function SummaryHeadline({ report }: { report: OutreachReport }) {
  const month = report.months.at(-1);
  const { contacting, members } = rosterSummary(report.members);

  return (
    <Card className="overflow-hidden rounded-lg border-border p-0 shadow-none">
      {month ? (
        <div className="border-b border-border p-5">
          <p className="text-sm text-muted-foreground">
            empreses contactades aquest mes
          </p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="text-4xl font-semibold tracking-tight tabular-nums">
              {formatCount(month.contacts)}
            </span>
            {month.target > 0 ? (
              <span className="text-lg font-medium text-muted-foreground tabular-nums">
                de {formatCount(month.target)}
              </span>
            ) : null}
          </p>
          {month.target > 0 ? (
            <>
              <div className="mt-3 max-w-md">
                <Bar value={month.contacts} max={month.target} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {report.target} per cada membre que ja hi és des d&apos;abans
                d&apos;aquest mes.
              </p>
            </>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">
              aquest mes no hi ha objectiu.
            </p>
          )}
        </div>
      ) : null}
      <div className="grid divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <StatTile
          label="aquest curs"
          value={formatCount(report.contacts.length)}
          hint={`empreses contactades a la campanya ${report.campaign.label}.`}
        />
        <StatTile
          label="membres que hi participen"
          value={`${formatCount(contacting)} de ${formatCount(members)}`}
          hint="han contactat almenys una empresa amb el seu compte."
        />
        <StatTile
          label="per contactar"
          value={formatCount(report.waiting.companies.length)}
          hint="amb telèfon o correu, i que encara ningú no ha tocat."
        />
      </div>
    </Card>
  );
}

export function MonthsPanel({ months }: { months: OutreachReport["months"] }) {
  const max = Math.max(0, ...months.flatMap((m) => [m.contacts, m.target]));
  return (
    <AnalyticsPanel title="mes a mes">
      <ol className="space-y-4">
        {months.map((month) => (
          <li key={month.key}>
            <BarRow
              label={formatMonthKey(month.key)}
              value={month.contacts}
              max={month.target > 0 ? month.target : max}
              trailing={
                <span className="text-xs text-muted-foreground tabular-nums">
                  {month.target > 0
                    ? `de ${formatCount(month.target)}`
                    : "sense objectiu"}
                </span>
              }
            />
          </li>
        ))}
      </ol>
    </AnalyticsPanel>
  );
}

export function OutcomesPanel({
  outcomes,
}: {
  outcomes: OutreachReport["outcomes"];
}) {
  const max = Math.max(0, ...outcomes.map((row) => row.count));
  return (
    <AnalyticsPanel title="com estan ara les contactades">
      {outcomes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          encara no s&apos;ha contactat cap empresa aquest curs.
        </p>
      ) : (
        <ol className="space-y-4">
          {outcomes.map((row) => (
            <li key={row.stageId}>
              {/* Odoo's own stage name, kept as it comes: record data, not
                  interface copy. */}
              <BarRow label={row.name} value={row.count} max={max} />
            </li>
          ))}
        </ol>
      )}
    </AnalyticsPanel>
  );
}

/** What the totals hide: work nobody gets credit for, and who cannot take part. */
export function SummaryNotes({ report }: { report: OutreachReport }) {
  const { shared, other } = uncredited(report.contacts);
  const { noAccount, portal } = rosterSummary(report.members);
  if (shared + other + noAccount + portal === 0) return null;

  return (
    <AnalyticsPanel title="a tenir en compte">
      <ul className="max-w-[72ch] list-disc space-y-2 pl-5 text-sm text-muted-foreground">
        {shared > 0 ? (
          <li>
            {formatCount(shared)} de les empreses contactades es van moure amb
            el compte compartit iaeste admin. no compten per a ningú, perquè no
            se sap qui va ser.
          </li>
        ) : null}
        {other > 0 ? (
          <li>
            {formatCount(other)} les va moure algú que no és membre actual o que
            fa servir un altre correu a odoo.
          </li>
        ) : null}
        {noAccount + portal > 0 ? (
          <li>
            {noAccount > 0
              ? `${formatCount(noAccount)} membres no tenen compte d'odoo amb cap dels seus correus. `
              : null}
            {portal > 0
              ? `${formatCount(portal)} en tenen un de tipus portal, que no deixa obrir el crm. `
              : null}
            <Link href="/analytics/members" className={INLINE_LINK}>
              mira qui són
            </Link>
            .
          </li>
        ) : null}
      </ul>
    </AnalyticsPanel>
  );
}
