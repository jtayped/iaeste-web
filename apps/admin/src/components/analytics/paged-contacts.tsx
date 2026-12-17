"use client";

import { useState } from "react";

import { ContactsTable } from "@/components/analytics/contacts-table";
import { Pagination } from "@/components/data-table/pagination";
import type { MemberOutreach, OutreachReportContact } from "@/lib/analytics";

/**
 * Contacted companies a page at a time. The API sends the whole list in one
 * snapshot, so paging here hides nothing the way it would on a partial one.
 */
export function PagedContacts({
  contacts,
  pageSize,
}: {
  contacts: MemberOutreach["contacts"] | OutreachReportContact[];
  pageSize: number;
}) {
  const [offset, setOffset] = useState(0);
  return (
    <div className="space-y-4">
      <ContactsTable contacts={contacts.slice(offset, offset + pageSize)} />
      <Pagination
        total={contacts.length}
        limit={pageSize}
        offset={offset}
        busy={false}
        onChange={setOffset}
      />
    </div>
  );
}
