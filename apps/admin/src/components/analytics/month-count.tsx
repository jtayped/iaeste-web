import { Check } from "lucide-react";

import { cn } from "@repo/ui/lib/utils";

import { monthState, type OutreachMonth } from "@/lib/analytics";

/**
 * One month of one person. A month that asks nothing of them shows a dash, so
 * it never reads as a zero they should answer for. The tick, not the colour,
 * says the target was met.
 */
export function MonthCount({
  month,
  target,
}: {
  month: OutreachMonth;
  target: number;
}) {
  const state = monthState(month, target);
  if (state === "free" && month.contacts === 0) {
    return (
      <span className="text-muted-foreground">
        <span aria-hidden>–</span>
        <span className="sr-only">sense objectiu</span>
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-baseline gap-1 tabular-nums",
        state === "met" && "font-semibold",
        month.contacts === 0 && "text-muted-foreground",
      )}
    >
      {state === "met" ? (
        <>
          <Check className="size-3.5 self-center text-secondary" aria-hidden />
          <span className="sr-only">objectiu fet: </span>
        </>
      ) : null}
      {month.contacts}
    </span>
  );
}
