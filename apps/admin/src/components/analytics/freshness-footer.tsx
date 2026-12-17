import { CloudOff } from "lucide-react";

import { formatDateTime } from "@/lib/format";

/**
 * Always visible, never a tooltip: every number above it is a snapshot, and a
 * snapshot with no timestamp is how a five-month-old figure gets quoted in a
 * meeting as today's. `stale` is an inline warning rather than a separate
 * screen: the data is still worth reading, it just needs an asterisk.
 */
export function FreshnessFooter({
  fetchedAt,
  stale,
}: {
  fetchedAt: string;
  stale: boolean;
}) {
  return (
    <footer className="space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
      <p>
        llegit d&apos;odoo el{" "}
        <span className="tabular-nums">{formatDateTime(fetchedAt)}</span> (utc).
        el servidor en guarda una còpia uns 5 minuts, així que aquestes xifres
        poden anar fins a 5 minuts endarrerides.
      </p>
      {stale ? (
        <p className="flex items-start gap-2 text-[var(--warning-soft-foreground)]">
          <CloudOff className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>
            odoo no responia a l&apos;última lectura: això és l&apos;última
            còpia bona que tenim, i pot ser més antiga que l&apos;hora
            d&apos;aquí dalt.
          </span>
        </p>
      ) : null}
    </footer>
  );
}
