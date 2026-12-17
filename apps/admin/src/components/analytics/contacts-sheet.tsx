"use client";

import { Button } from "@repo/ui/button";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@repo/ui/drawer";

import { PagedContacts } from "@/components/analytics/paged-contacts";
import { formatCount, type MemberOutreach } from "@/lib/analytics";

/** Everything one person has contacted, behind the short list on their page. */
export function ContactsSheet({
  contacts,
}: {
  contacts: MemberOutreach["contacts"];
}) {
  return (
    <Drawer>
      <Button
        variant="outline"
        size="sm"
        className="min-h-11 w-full sm:min-h-9 sm:w-auto"
      >
        mostra-les totes ({formatCount(contacts.length)})
      </Button>
      <DrawerContent className="w-full sm:max-w-2xl">
        <DrawerHeader>
          <DrawerTitle>empreses contactades</DrawerTitle>
        </DrawerHeader>
        <DrawerBody className="mt-6">
          <PagedContacts contacts={contacts} pageSize={10} />
        </DrawerBody>
        {/* React Aria ships no Catalan bundle; unlabelled, this reads "Close". */}
        <DrawerClose aria-label="tanca" />
      </DrawerContent>
    </Drawer>
  );
}
