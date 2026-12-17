import { Check, Lock } from "lucide-react";

import { Card } from "@repo/ui/card";
import { cn } from "@repo/ui/lib/utils";

import {
  AnalyticsPanel,
  Bar,
  StatTile,
} from "@/components/analytics/primitives";
import { formatMonthKey, type MemberOutreach } from "@/lib/analytics";
import { outreachProgress, type Milestone } from "@/lib/outreach-progress";

function monthMessage(contacts: number, target: number, due: boolean): string {
  const left = target - contacts;
  if (left < 0) return `objectiu fet, i ${-left} de més`;
  if (left === 0) return "objectiu fet";
  if (!due) return "aquest mes no tens objectiu, però sumen igual";
  return left === 1 ? "te'n falta 1" : `te'n falten ${left}`;
}

function Slots({ filled, target }: { filled: number; target: number }) {
  return (
    <div className="mt-4 flex gap-2" aria-hidden>
      {Array.from({ length: target }, (_, index) => (
        <span
          key={index}
          className={cn(
            "flex size-10 items-center justify-center rounded-full border-2",
            index < filled
              ? "border-secondary bg-secondary text-secondary-foreground"
              : "border-dashed border-border",
          )}
        >
          {index < filled ? <Check className="size-5" /> : null}
        </span>
      ))}
    </div>
  );
}

function MilestoneTile({ milestone }: { milestone: Milestone }) {
  const { goal, label, value } = milestone;
  const done = value >= goal;
  return (
    <li
      className={cn(
        "rounded-lg border p-3",
        done ? "border-secondary" : "border-border",
      )}
    >
      <p
        className={cn(
          "flex items-center gap-2 text-sm",
          done ? "font-medium" : "text-muted-foreground",
        )}
      >
        {done ? (
          <Check className="size-4 shrink-0 text-secondary" aria-hidden />
        ) : (
          <Lock className="size-4 shrink-0" aria-hidden />
        )}
        {label}
        {done ? <span className="sr-only">, aconseguida</span> : null}
      </p>
      {done ? null : (
        <div className="mt-3 flex items-center gap-2">
          <Bar value={value} max={goal} />
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {value} de {goal}
          </span>
        </div>
      )}
    </li>
  );
}

/** The viewer's own month, streak and milestones for this campaign. */
export function OwnProgress({ outreach }: { outreach: MemberOutreach }) {
  const { best, milestones, month, streak } = outreachProgress(outreach);
  const { target } = outreach;
  const done = milestones.filter((row) => row.value >= row.goal).length;

  return (
    <>
      <Card className="overflow-hidden rounded-lg border-border p-0 shadow-none">
        {month ? (
          <div className="border-b border-border p-5">
            <p className="text-sm text-muted-foreground">
              les teves empreses d&apos;aquest mes
            </p>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
              <span className="text-4xl font-semibold tracking-tight tabular-nums">
                {month.contacts}
              </span>
              <span className="text-lg font-medium text-muted-foreground tabular-nums">
                de {target}
              </span>
            </p>
            <Slots filled={month.contacts} target={target} />
            <p className="mt-3 text-sm font-medium">
              {monthMessage(month.contacts, target, month.due)}
            </p>
          </div>
        ) : null}
        <div className="grid grid-cols-2 divide-x divide-border">
          <StatTile
            label="ratxa"
            value={streak === 1 ? "1 mes" : `${streak} mesos`}
          />
          <StatTile
            label="millor mes"
            value={
              best ? `${best.contacts} · ${formatMonthKey(best.key)}` : "–"
            }
          />
        </div>
      </Card>
      <AnalyticsPanel title={`fites · ${done} de ${milestones.length}`}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {milestones.map((milestone) => (
            <MilestoneTile key={milestone.label} milestone={milestone} />
          ))}
        </ul>
      </AnalyticsPanel>
    </>
  );
}
