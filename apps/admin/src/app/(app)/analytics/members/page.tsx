import {
  AnalyticsPage,
  analyticsMetadata,
} from "@/components/analytics/analytics-page";
import { CountingRule } from "@/components/analytics/counting-rule";
import { MembersTable } from "@/components/analytics/members-table";

export const dynamic = "force-dynamic";
export const metadata = analyticsMetadata("members");

export default function AnalyticsMembersPage() {
  return (
    <AnalyticsPage page="members">
      {(report) => (
        <>
          <MembersTable report={report} />
          <CountingRule target={report.target} />
        </>
      )}
    </AnalyticsPage>
  );
}
