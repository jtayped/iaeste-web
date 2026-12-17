import {
  AnalyticsPage,
  analyticsMetadata,
} from "@/components/analytics/analytics-page";
import { ContactsTable } from "@/components/analytics/contacts-table";

export const dynamic = "force-dynamic";
export const metadata = analyticsMetadata("contacted");

export default function AnalyticsContactedPage() {
  return (
    <AnalyticsPage page="contacted">
      {(report) => <ContactsTable contacts={report.contacts} />}
    </AnalyticsPage>
  );
}
