import {
  AnalyticsFrame,
  analyticsMetadata,
} from "@/components/analytics/analytics-page";
import { AccountNote, Contacts } from "@/components/analytics/member-outreach";
import { OwnProgress } from "@/components/analytics/own-progress";
import { fetchOwnOutreach } from "@/lib/analytics.server";

export const dynamic = "force-dynamic";
export const metadata = analyticsMetadata("own");

export default async function AnalyticsOwnPage() {
  return (
    <AnalyticsFrame
      page="own"
      result={await fetchOwnOutreach()}
      missing={{
        title: "encara no hi ha res a comptar",
        description:
          "no hi ha cap campanya actual, o el teu compte no hi consta com a membre.",
      }}
    >
      {(outreach) => (
        <>
          <AccountNote account={outreach.account} own />
          <OwnProgress outreach={outreach} />
          <Contacts outreach={outreach} />
        </>
      )}
    </AnalyticsFrame>
  );
}
