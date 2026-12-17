import {
  AnalyticsPage,
  analyticsMetadata,
} from "@/components/analytics/analytics-page";
import { CalendarPanels } from "@/components/analytics/calendar";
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
            <CalendarPanels report={report} />
            <MonthsPanel months={report.months} />
            <OutcomesPanel outcomes={report.outcomes} />
          </div>
          <SummaryNotes report={report} />
        </>
      )}
    </AnalyticsPage>
  );
}
