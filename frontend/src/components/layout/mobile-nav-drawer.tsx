"use client";

import { useState } from "react";
import type { AreaNavigation } from "@/config/navigation";
import { IconButton } from "../ui/button";
import { Drawer } from "../ui/dialog";
import { SidebarNav } from "./sidebar-nav";

/** Menu button and navigation drawer for workspaces below the `lg` breakpoint. */
export function MobileNavDrawer({
  navigation,
  title,
}: {
  navigation: AreaNavigation;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton
        label="Open navigation"
        icon="menu"
        aria-expanded={open}
        aria-haspopup="dialog"
        className="lg:hidden"
        onClick={() => {
          setOpen(true);
        }}
      />
      <Drawer open={open} onOpenChange={setOpen} side="start" title={title}>
        <SidebarNav
          navigation={navigation}
          label={`${title} navigation`}
          onNavigate={() => {
            setOpen(false);
          }}
        />
      </Drawer>
    </>
  );
}
