"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { IconButton } from "../ui/button";

/** Disclosure menu for the public navigation below the `md` breakpoint. Escape closes it. */
export function PublicMobileMenu({
  items,
}: {
  items: readonly { id: string; label: string; href: string }[];
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <IconButton
        label={open ? "Close menu" : "Open menu"}
        icon={open ? "x" : "menu"}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpen((value) => !value);
        }}
      />
      <nav
        id={panelId}
        aria-label="Main"
        hidden={!open}
        className="bg-background border-border absolute inset-x-0 top-16 border-b shadow-lg"
      >
        <ul className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3">
          {[...items, { id: "get-started", label: "Get started", href: "/#availability" }].map(
            (item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={() => {
                    setOpen(false);
                  }}
                  className="text-body-md text-foreground hover:bg-muted flex min-h-(--target-min) items-center rounded-lg px-3 py-2"
                >
                  {item.label}
                </Link>
              </li>
            ),
          )}
        </ul>
      </nav>
    </div>
  );
}
