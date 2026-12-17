import Link from "next/link";
import { CalendarOff } from "lucide-react";

import { cn } from "@repo/ui/lib/utils";

import { FreshnessFooter } from "@/components/analytics/freshness-footer";
import { UnavailableState } from "@/components/analytics/unavailable-state";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { PageShell } from "@/components/shell/page-shell";
import type { OutreachReport, OutreachResult } from "@/lib/analytics";
import { fetchOutreachReport } from "@/lib/analytics.server";
import { adminMetadata, type BreadcrumbEntry } from "@/lib/page-title";
import {
  hasPageCapability,
  requirePageCapability,
} from "@/lib/permissions.server";

/** The analytics pages, in the order the tabs show them. */
export const ANALYTICS_PAGES = {
  own: {
    href: "/analytics",
    tab: "jo",
    title: "analítiques",
    description: "les empreses que has contactat aquest curs.",
  },
  summary: {
    href: "/analytics/summary",
    tab: "resum",
    title: "resum",
    description: "com va la campanya de trucades i correus a empreses.",
  },
  members: {
    href: "/analytics/members",
    tab: "membres",
    title: "empreses per membre",
    description: "quantes empreses ha contactat cadascú, mes a mes.",
  },
  contacted: {
    href: "/analytics/contacted",
    tab: "contactades",
    title: "empreses contactades",
    description:
      "cada empresa contactada aquest curs, qui ho va fer i com està.",
  },
  waiting: {
    href: "/analytics/waiting",
    tab: "per contactar",
    title: "empreses per contactar",
    description: "les que encara ningú no ha contactat aquest curs.",
  },
} as const;

export type AnalyticsPageKey = keyof typeof ANALYTICS_PAGES;

function breadcrumb(page: AnalyticsPageKey): BreadcrumbEntry[] {
  return page === "own"
    ? [{ label: "analítiques" }]
    : [
        { label: "analítiques", href: "/analytics" },
        { label: ANALYTICS_PAGES[page].tab },
      ];
}

export function analyticsMetadata(page: AnalyticsPageKey) {
  const { title, description } = ANALYTICS_PAGES[page];
  return adminMetadata(breadcrumb(page), title, description);
}

/**
 * Links rather than a tab widget: each view is a page with its own address.
 * Someone who can only open their own page gets no tabs.
 */
function AnalyticsTabs({ current }: { current: AnalyticsPageKey }) {
  return (
    <nav
      aria-label="seccions d'analítiques"
      className="-mx-4 overflow-x-auto border-b border-border px-4 md:mx-0 md:px-0"
    >
      <ul className="flex gap-5">
        {Object.entries(ANALYTICS_PAGES).map(([key, page]) => {
          const active = key === current;
          return (
            <li key={key}>
              <Link
                href={page.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px flex min-h-11 items-center border-b-2 text-sm whitespace-nowrap ring-ring outline-none focus-visible:ring-2",
                  active
                    ? "border-secondary font-medium text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {page.tab}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * The frame of every analytics page: the tabs, and the screens for when there
 * is nothing to show. `children` renders only with data.
 */
export async function AnalyticsFrame<
  T extends { fetchedAt: string; stale: boolean },
>({
  page,
  result,
  missing,
  children,
}: {
  page: AnalyticsPageKey;
  result: OutreachResult<T>;
  missing: { title: string; description: string };
  children: (data: T) => React.ReactNode;
}) {
  const { title, description } = ANALYTICS_PAGES[page];

  return (
    <PageShell
      breadcrumb={breadcrumb(page)}
      title={title}
      description={description}
    >
      {(await hasPageCapability("analytics.read")) ? (
        <AnalyticsTabs current={page} />
      ) : null}
      {result.status === "ok" ? (
        <>
          {children(result.data)}
          <FreshnessFooter
            fetchedAt={result.data.fetchedAt}
            stale={result.data.stale}
          />
        </>
      ) : result.status === "unavailable" ? (
        <UnavailableState detail={result.message} />
      ) : result.status === "notFound" ? (
        <EmptyState icon={CalendarOff} {...missing} />
      ) : result.status === "forbidden" ? (
        <ErrorState
          title="no tens accés a aquestes dades"
          detail="la sessió no té el permís per veure les analítiques"
        />
      ) : (
        <ErrorState detail={result.message} />
      )}
    </PageShell>
  );
}

/** A page about the whole committee, for whoever may read everyone's figures. */
export async function AnalyticsPage({
  page,
  children,
}: {
  page: Exclude<AnalyticsPageKey, "own">;
  children: (report: OutreachReport) => React.ReactNode;
}) {
  await requirePageCapability("analytics.read");
  return (
    <AnalyticsFrame
      page={page}
      result={await fetchOutreachReport()}
      missing={{
        title: "no hi ha cap campanya actual",
        description:
          "les empreses es compten per campanya. marca'n una com a actual i les xifres sortiran aquí.",
      }}
    >
      {children}
    </AnalyticsFrame>
  );
}
