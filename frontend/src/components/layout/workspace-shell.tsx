import Link from "next/link";
import type { ReactNode } from "react";
import { findItem, hrefFor, type AreaNavigation } from "@/config/navigation";
import { brand } from "@/config/brand";
import { Logo } from "@/design-system/brand/logo";
import { Avatar } from "../ui/avatar";
import { IconLink } from "../ui/button";
import type { Viewer } from "@/lib/auth/types";
import { AccountMenu } from "./account-menu";
import { MobileNavDrawer } from "./mobile-nav-drawer";
import { SidebarNav } from "./sidebar-nav";
import { SkipLink } from "./skip-link";

/**
 * Professional workspace layout shared by the employer (standard density) and
 * Super Admin (compact density) applications. Reference: design-reference
 * DashboardLayout, Sidebar and TopNav. Sidebar from `lg`, drawer below it.
 */
export interface WorkspaceShellProps {
  readonly navigation: AreaNavigation;
  readonly viewer: Viewer;
  readonly children: ReactNode;
  /** Optional notice above the header (used only by design previews). */
  readonly banner?: ReactNode;
  readonly canSignOut?: boolean;
}

export function WorkspaceShell({
  navigation,
  viewer,
  children,
  banner,
  canSignOut = true,
}: WorkspaceShellProps) {
  const notifications = findItem(navigation, "notifications");
  const account = findItem(navigation, "account");
  return (
    <div
      data-experience={navigation.area}
      className="bg-canvas min-h-dvh lg:grid lg:grid-cols-[17.5rem_minmax(0,1fr)]"
    >
      <SkipLink />
      <aside className="bg-card border-border sticky top-0 hidden h-dvh flex-col border-e lg:flex">
        <div className="border-border flex h-16 shrink-0 items-center gap-3 border-b px-4">
          <Link href={navigation.basePath} className="rounded-lg">
            <Logo variant="mark" className="pointer-events-none" />
          </Link>
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="text-label-lg text-foreground truncate">{brand.name}</span>
            <span className="text-body-xs text-muted-foreground">{navigation.label}</span>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <SidebarNav navigation={navigation} label={`${navigation.label} navigation`} />
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="bg-card/90 border-border sticky top-0 z-40 border-b backdrop-blur-sm">
          {banner}
          <div className="flex h-14 items-center gap-2 px-4 lg:h-16 lg:px-6">
            <MobileNavDrawer navigation={navigation} title={navigation.label} />
            <Link href={navigation.basePath} className="rounded-lg lg:hidden">
              <Logo variant="mark" className="pointer-events-none" />
            </Link>
            <span className="text-label-lg text-foreground truncate lg:hidden">
              {navigation.label}
            </span>
            <div className="ms-auto flex items-center gap-1">
              {notifications && (
                <IconLink
                  href={hrefFor(navigation, notifications)}
                  label={notifications.label}
                  icon={notifications.icon}
                />
              )}
              <AccountMenu
                viewer={viewer}
                canSignOut={canSignOut}
                triggerClassName="hover:bg-muted flex min-h-(--target-min) items-center rounded-full p-1"
                trigger={<Avatar size="sm" decorative />}
                link={
                  account
                    ? {
                        label: account.label,
                        href: hrefFor(navigation, account),
                        icon: account.icon,
                      }
                    : undefined
                }
              />
            </div>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-(--density-section-gap) px-4 py-6 lg:px-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
