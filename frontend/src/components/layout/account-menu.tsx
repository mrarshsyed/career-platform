"use client";

import { hardNavigate } from "@/lib/hard-navigate";
import { useState, type ReactNode } from "react";
import type { IconName } from "../icons/icons";
import { DropdownMenu, type DropdownItem } from "../ui/dropdown-menu";
import { api } from "@/lib/api/client";
import type { Viewer } from "@/lib/auth/types";

export interface AccountMenuProps {
  readonly viewer: Viewer;
  readonly trigger: ReactNode;
  readonly triggerClassName: string;
  readonly link?: { readonly label: string; readonly href: string; readonly icon?: IconName };
  /** False in design previews with a fixture viewer: sign-out is shown but disabled. */
  readonly canSignOut?: boolean;
}

/** Account menu: who is signed in, the account link and a working Sign out. */
export function AccountMenu({
  viewer,
  trigger,
  triggerClassName,
  link,
  canSignOut = true,
}: AccountMenuProps) {
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await api.post("/auth/logout");
    } finally {
      // A full navigation drops every client-side cache of the signed-in pages.
      hardNavigate("/sign-in");
    }
  }

  const items: DropdownItem[] = [
    ...(link ? [{ kind: "link" as const, ...link }] : []),
    { kind: "separator" },
    {
      kind: "action",
      label: signingOut ? "Signing out…" : "Sign out",
      disabled: !canSignOut || signingOut,
      onSelect: () => {
        void signOut();
      },
    },
  ];

  return (
    <DropdownMenu
      triggerLabel="Account menu"
      triggerClassName={triggerClassName}
      trigger={trigger}
      header={
        <div className="flex min-w-0 flex-col">
          <p className="text-label-md text-foreground truncate">{viewer.fullName}</p>
          <p className="text-body-sm text-muted-foreground truncate">{viewer.email}</p>
        </div>
      }
      items={items}
    />
  );
}
