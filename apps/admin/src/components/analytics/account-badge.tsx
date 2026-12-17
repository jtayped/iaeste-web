"use client";

import { useState } from "react";

import { badgeVariants } from "@repo/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@repo/ui/tooltip";

import type { OutreachAccount } from "@/lib/analytics";

const ACCOUNT: Record<
  Exclude<OutreachAccount, "ok">,
  { label: string; detail: string }
> = {
  none: {
    label: "sense compte d'odoo",
    detail: "no hi ha cap compte d'odoo amb els correus que té a la web.",
  },
  portal: {
    label: "sense accés al crm",
    detail:
      "té un compte d'odoo de tipus portal, que no pot obrir el crm. un admin d'odoo l'ha de passar a usuari intern.",
  },
};

/** Why a member cannot be credited. A tap opens it too: touch has no hover. */
export function AccountBadge({
  account,
}: {
  account: Exclude<OutreachAccount, "ok">;
}) {
  const [open, setOpen] = useState(false);
  const { label, detail } = ACCOUNT[account];
  return (
    <Tooltip isOpen={open} onOpenChange={setOpen}>
      <TooltipTrigger>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={badgeVariants({
            variant: "outline",
            className:
              "relative mt-1 w-fit cursor-help whitespace-nowrap ring-ring outline-none after:absolute after:inset-x-0 after:-inset-y-2.5 focus-visible:ring-2",
          })}
        >
          {label}
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">{detail}</TooltipContent>
    </Tooltip>
  );
}
