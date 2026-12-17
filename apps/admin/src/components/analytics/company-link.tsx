import { ArrowUpRight } from "lucide-react";

import { odooLeadUrl } from "@/lib/analytics";
import { ODOO_URL } from "@/lib/nav";

/** A company's name, opening its record in Odoo in a new tab. */
export function CompanyLink({
  leadId,
  name,
}: {
  leadId: number;
  name: string;
}) {
  return (
    <a
      href={odooLeadUrl(ODOO_URL, leadId)}
      target="_blank"
      rel="noopener noreferrer"
      className="group inline-flex min-w-0 items-start gap-1.5 rounded-sm font-medium ring-ring outline-none hover:text-secondary focus-visible:ring-2"
    >
      <span className="min-w-0 break-words">{name}</span>
      <ArrowUpRight
        className="mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-secondary"
        aria-hidden
      />
      <span className="sr-only">(s&apos;obre a odoo)</span>
    </a>
  );
}
