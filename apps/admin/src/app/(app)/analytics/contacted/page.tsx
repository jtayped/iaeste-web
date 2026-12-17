import {
  AnalyticsPage,
  analyticsMetadata,
} from "@/components/analytics/analytics-page";
import { PagedContacts } from "@/components/analytics/paged-contacts";

export const dynamic = "force-dynamic";
export const metadata = analyticsMetadata("contacted");

export default function AnalyticsContactedPage() {
  return (
    <AnalyticsPage page="contacted">
      {(report) => <PagedContacts contacts={report.contacts} pageSize={20} />}
    </AnalyticsPage>
  );
}
