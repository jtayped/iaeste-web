import Link from "next/link";

import { Badge } from "@repo/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/table";

import { MonthCount } from "@/components/analytics/month-count";
import {
  formatCount,
  formatMonthKey,
  type OutreachAccount,
  type OutreachReport,
} from "@/lib/analytics";

const ACCOUNT_LABEL: Record<OutreachAccount, string | null> = {
  ok: null,
  portal: "compte portal",
  none: "sense compte d'odoo",
};

/**
 * Every current member by month, most companies first.
 *
 * Not a `<DataTable>`: a fixed, server-rendered breakdown of one snapshot with
 * no query of its own. The total sits before the months so a phone shows it
 * without scrolling sideways.
 */
export function MembersTable({ report }: { report: OutreachReport }) {
  return (
    <section className="space-y-3">
      <div className="overflow-x-auto rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="px-3">membre</TableHead>
              <TableHead className="px-3 text-right">total</TableHead>
              <TableHead className="px-3 text-right">amb nota</TableHead>
              {report.months.map((month) => (
                <TableHead key={month.key} className="px-3 text-right">
                  {formatMonthKey(month.key)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.members.map((member) => {
              const account = ACCOUNT_LABEL[member.account];
              return (
                <TableRow key={member.userId}>
                  <TableCell className="px-3 py-3">
                    <Link
                      href={`/members/${member.userId}`}
                      className="rounded-sm font-medium ring-ring outline-none hover:text-secondary focus-visible:ring-2"
                    >
                      {member.name} {member.surnames}
                    </Link>
                    {account ? (
                      <Badge variant="outline" className="mt-1 block w-fit">
                        {account}
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell className="px-3 py-3 text-right font-semibold tabular-nums">
                    {formatCount(member.total)}
                  </TableCell>
                  <TableCell className="px-3 py-3 text-right text-muted-foreground tabular-nums">
                    {formatCount(member.withLog)}
                  </TableCell>
                  {member.months.map((month) => (
                    <TableCell key={month.key} className="px-3 py-3 text-right">
                      <MonthCount month={month} target={report.target} />
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <p className="max-w-[72ch] text-xs text-muted-foreground">
        la marca vol dir que aquell mes va arribar a {report.target}. el guió,
        que aquell mes encara no li tocava. «compte portal» és un compte
        d&apos;odoo que no deixa obrir el crm.
      </p>
    </section>
  );
}
