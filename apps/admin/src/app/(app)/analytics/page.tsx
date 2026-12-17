import {
  AnalyticsPage,
  analyticsMetadata,
} from "@/components/analytics/analytics-page";
import { CountingRule } from "@/components/analytics/counting-rule";
import {
  MonthsPanel,
  OutcomesPanel,
  SummaryHeadline,
  SummaryNotes,
} from "@/components/analytics/summary";

export const dynamic = "force-dynamic";
export const metadata = analyticsMetadata("summary");

export default function AnalyticsSummaryPage() {
  return (
    <AnalyticsPage page="summary">
      {(report) => (
        <>
          <SummaryHeadline report={report} />
          <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
            <MonthsPanel months={report.months} />
            <OutcomesPanel outcomes={report.outcomes} />
          </div>
          <SummaryNotes report={report} />
          <CountingRule target={report.target} />
        </>
      )}
    </AnalyticsPage>
  );
}
