import { cache } from "react";

import type { components } from "@repo/api-client";

import type {
  MemberOutreach,
  OutreachReport,
  OutreachResult,
} from "./analytics";
import { getServerApiClient } from "./api.server";

type ApiClient = Awaited<ReturnType<typeof getServerApiClient>>;

async function read<T>(
  request: (client: ApiClient) => Promise<{
    data?: T;
    error?: components["schemas"]["ApiError"];
    response: Response;
  }>,
): Promise<OutreachResult<T>> {
  let result;
  try {
    result = await request(await getServerApiClient());
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "error desconegut",
    };
  }

  const { status } = result.response;
  if (status === 401 || status === 403) return { status: "forbidden" };
  if (status === 404) return { status: "notFound" };
  if (result.error?.error.code === "UPSTREAM_UNAVAILABLE") {
    return { status: "unavailable", message: result.error.error.message };
  }
  if (result.error || !result.data) {
    return { status: "error", message: `l'api ha respost ${status}` };
  }
  return { status: "ok", data: result.data };
}

/**
 * Server-side reads of the outreach figures. The API keeps its own five-minute
 * copy of Odoo, so none of these reaches Odoo on every render.
 */
export const fetchOutreachReport = cache(() =>
  read<OutreachReport>((client) =>
    client.GET("/v1/admin/analytics/outreach", { cache: "no-store" }),
  ),
);

export const fetchMemberOutreach = cache((userId: string) =>
  read<MemberOutreach>((client) =>
    client.GET("/v1/admin/members/{userId}/outreach", {
      params: { path: { userId } },
      cache: "no-store",
    }),
  ),
);

export const fetchOwnOutreach = cache(() =>
  read<MemberOutreach>((client) =>
    client.GET("/v1/admin/profile/outreach", { cache: "no-store" }),
  ),
);
