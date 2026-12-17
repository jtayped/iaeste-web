import { requirePageCapability } from "@/lib/permissions.server";

/**
 * Everyone may open their own page here. The ones about the whole committee
 * ask for `analytics.read` in `<AnalyticsPage>`.
 */
export default async function AnalyticsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePageCapability("admin.access");
  return children;
}
