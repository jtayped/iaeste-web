import {
  AnalyticsPage,
  analyticsMetadata,
} from "@/components/analytics/analytics-page";
import { WaitingList } from "@/components/analytics/waiting-list";

export const dynamic = "force-dynamic";
export const metadata = analyticsMetadata("waiting");

export default function AnalyticsWaitingPage() {
  return (
    <AnalyticsPage page="waiting">
      {(report) => <WaitingList waiting={report.waiting} />}
    </AnalyticsPage>
  );
}
