import { Mail, PartyPopper, Phone } from "lucide-react";

import { CompanyLink } from "@/components/analytics/company-link";
import { EmptyState } from "@/components/empty-state";
import { formatCount, type OutreachReport } from "@/lib/analytics";

/** Companies free to contact, A to Z, each opening its record in Odoo. */
export function WaitingList({
  waiting,
}: {
  waiting: OutreachReport["waiting"];
}) {
  const { companies, unreachable } = waiting;
  return (
    <section className="space-y-3">
      <p className="max-w-[72ch] text-sm text-muted-foreground">
        {formatCount(companies.length)} empreses a «Prospectes» amb telèfon o
        correu. quan en contactis una, mou-la d&apos;etapa a odoo amb el teu
        compte.
        {unreachable > 0
          ? ` n'hi ha ${formatCount(unreachable)} més sense cap dada de contacte, que no surten aquí.`
          : null}
      </p>
      {companies.length === 0 ? (
        <EmptyState
          icon={PartyPopper}
          title="no en queda cap"
          description="totes les empreses amb dades de contacte ja s'han contactat aquest curs. se'n poden afegir de noves a odoo."
        />
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {companies.map((company) => (
            <li
              key={company.leadId}
              className="flex min-h-11 items-center justify-between gap-3 px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <CompanyLink leadId={company.leadId} name={company.name} />
                {company.ownerName ? (
                  <p className="text-xs text-muted-foreground">
                    se l&apos;ha assignada {company.ownerName}
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0 gap-2 text-muted-foreground">
                {company.hasPhone ? (
                  <Phone className="size-4" aria-label="té telèfon" />
                ) : null}
                {company.hasEmail ? (
                  <Mail className="size-4" aria-label="té correu" />
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
