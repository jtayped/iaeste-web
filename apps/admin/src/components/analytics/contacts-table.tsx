import Link from "next/link";
import { Check, PhoneOff } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/table";

import { CompanyLink } from "@/components/analytics/company-link";
import { DateCell } from "@/components/data-table/date-cell";
import { EmptyState } from "@/components/empty-state";
import type { MemberOutreach, OutreachReportContact } from "@/lib/analytics";

function Who({ contact }: { contact: OutreachReportContact }) {
  if (contact.member) {
    return (
      <Link
        href={`/members/${contact.member.userId}`}
        className="rounded-sm ring-ring outline-none hover:text-secondary focus-visible:ring-2"
      >
        {contact.member.name}
      </Link>
    );
  }
  return (
    <span className="text-muted-foreground">
      {contact.shared ? "compte compartit" : "no és membre actual"}
    </span>
  );
}

function isReportContact(
  contact: MemberOutreach["contacts"][number] | OutreachReportContact,
): contact is OutreachReportContact {
  return "member" in contact;
}

/**
 * Contacted companies, newest first. On the analytics page each row also says
 * who made the contact; on one person's history that column would repeat them.
 */
export function ContactsTable({
  contacts,
}: {
  contacts: MemberOutreach["contacts"] | OutreachReportContact[];
}) {
  if (contacts.length === 0) {
    return (
      <EmptyState
        icon={PhoneOff}
        title="cap empresa contactada"
        description="quan algú tregui una empresa de «Prospectes» a odoo, sortirà aquí."
      />
    );
  }
  const showWho = isReportContact(contacts[0]!);

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="px-3">empresa</TableHead>
            {showWho ? <TableHead className="px-3">qui</TableHead> : null}
            <TableHead className="px-3">quan</TableHead>
            <TableHead className="px-3">etapa actual</TableHead>
            <TableHead className="px-3">nota</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {contacts.map((contact) => (
            <TableRow key={`${contact.leadId}-${contact.at}`}>
              <TableCell className="px-3 py-3">
                <CompanyLink leadId={contact.leadId} name={contact.company} />
              </TableCell>
              {isReportContact(contact) ? (
                <TableCell className="px-3 py-3">
                  <Who contact={contact} />
                </TableCell>
              ) : null}
              <TableCell className="px-3 py-3 whitespace-nowrap">
                <DateCell value={contact.at} />
              </TableCell>
              <TableCell className="px-3 py-3 text-muted-foreground">
                {contact.stageName ?? "esborrada"}
              </TableCell>
              <TableCell className="px-3 py-3">
                {contact.hasLog ? (
                  <>
                    <Check className="size-4 text-secondary" aria-hidden />
                    <span className="sr-only">amb nota</span>
                  </>
                ) : (
                  <span className="text-muted-foreground">
                    <span aria-hidden>–</span>
                    <span className="sr-only">sense nota</span>
                  </span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
