import { cn } from "@repo/ui/lib/utils";

import { AnalyticsPanel } from "@/components/analytics/primitives";
import { formatCount, type OutreachReport } from "@/lib/analytics";
import { outreachCalendar, type CalendarState } from "@/lib/outreach-calendar";

function CalendarRow({
  title,
  detail,
  status,
  state,
}: {
  title: string;
  detail: string | null;
  status: string;
  state: CalendarState;
}) {
  return (
    <li
      aria-current={state === "current" ? "date" : undefined}
      className={cn(
        "flex items-baseline justify-between gap-3 py-3 text-sm first:pt-0 last:pb-0",
        state !== "current" && "text-muted-foreground",
      )}
    >
      <div className="min-w-0">
        <p className={cn(state === "current" && "font-semibold")}>{title}</p>
        {detail ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>
        ) : null}
      </div>
      <span
        className={cn(
          "shrink-0 text-xs",
          state === "current" && "font-medium text-secondary",
        )}
      >
        {status}
      </span>
    </li>
  );
}

const PERIOD_STATUS = { current: "ara", next: "pròxim", past: "acabat" };
const DEADLINE_STATUS = {
  current: "aquests dies",
  next: "pendent",
  past: "passada",
};

function daysLeftText(days: number): string {
  if (days === 0) return "acaba avui";
  return days === 1 ? "queda 1 dia" : `queden ${days} dies`;
}

/** Where the campaign is: its periods with their contacts, and the deadlines. */
export function CalendarPanels({ report }: { report: OutreachReport }) {
  const firstMonth = report.months[0]?.key;
  if (!firstMonth) return null;
  const { deadlines, periods } = outreachCalendar(
    firstMonth,
    report.contacts,
    new Date(),
  );

  return (
    <>
      <AnalyticsPanel title="períodes">
        <ol className="divide-y divide-border">
          {periods.map((period) => (
            <CalendarRow
              key={period.key}
              title={period.label}
              detail={
                period.state === "next"
                  ? null
                  : period.contacts === 1
                    ? "1 empresa contactada"
                    : `${formatCount(period.contacts)} empreses contactades`
              }
              status={
                period.daysLeft === null
                  ? PERIOD_STATUS[period.state]
                  : daysLeftText(period.daysLeft)
              }
              state={period.state}
            />
          ))}
        </ol>
      </AnalyticsPanel>
      <AnalyticsPanel title="dates límit">
        <ol className="divide-y divide-border">
          {deadlines.map((deadline) => (
            <CalendarRow
              key={deadline.key}
              title={deadline.label}
              detail={deadline.when}
              status={DEADLINE_STATUS[deadline.state]}
              state={deadline.state}
            />
          ))}
        </ol>
      </AnalyticsPanel>
    </>
  );
}
