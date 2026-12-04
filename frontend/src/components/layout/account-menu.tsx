"use client";

import { hardNavigate } from "@/lib/hard-navigate";
import { useState, type ReactNode } from "react";
import type { IconName } from "../icons/icons";
import { Alert } from "../ui/alert";
import { Button } from "../ui/button";
import { DropdownMenu, type DropdownItem } from "../ui/dropdown-menu";
import { ApiError, api } from "@/lib/api/client";
import type { Viewer } from "@/lib/auth/types";

const SIGN_OUT_FAILED =
  "You are still signed in because the sign-out could not be confirmed. Check your connection and try again.";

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
  const [failed, setFailed] = useState<string | null>(null);

  async function signOut() {
    setSigningOut(true);
    setFailed(null);
    try {
      await api.post("/auth/logout");
    } catch (error) {
      // Leave only once the backend has confirmed the session is gone; otherwise the
      // browser could show the sign-in page while the session is still valid.
      setFailed(
        error instanceof ApiError && error.code === "throttled" ? error.message : SIGN_OUT_FAILED,
      );
      setSigningOut(false);
      return;
    }
    // A full navigation drops every client-side cache of the signed-in pages.
    hardNavigate("/sign-in");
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
    <>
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
      {failed && (
        <div className="fixed inset-x-4 top-4 z-50 sm:start-auto sm:end-4 sm:w-96">
          <Alert
            tone="error"
            live="alert"
            title="Sign-out failed"
            className="shadow-lg"
            action={
              <div className="flex flex-col gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    void signOut();
                  }}
                >
                  Try again
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setFailed(null);
                  }}
                >
                  Dismiss
                </Button>
              </div>
            }
          >
            {failed}
          </Alert>
        </div>
      )}
    </>
  );
}
