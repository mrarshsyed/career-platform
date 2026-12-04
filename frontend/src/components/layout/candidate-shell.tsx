import Link from "next/link";
import type { ReactNode } from "react";
import { candidateNavigation, findItem, hrefFor, type AreaNavigation } from "@/config/navigation";
import { Logo } from "@/design-system/brand/logo";
import type { Viewer } from "@/lib/auth/types";
import { Avatar } from "../ui/avatar";
import { IconLink } from "../ui/button";
import { Icon } from "../icons/icons";
import { AccountMenu } from "./account-menu";
import { AreaNavLink } from "./nav-link";
import { SkipLink } from "./skip-link";

/**
 * Candidate workspace layout (reference: design-reference CandidateLayout).
 * Comfortable density. Desktop: top navigation. Mobile: bottom navigation
 * below `lg` (a Package 1 requirement; the reference used a menu drop-down
 * from `md`, where five labels plus the utilities overflow at 768 px).
 */
export interface CandidateShellProps {
  readonly viewer: Viewer;
  readonly children: ReactNode;
  /** Defaults to the real `/career` navigation; design previews pass a re-based copy. */
  readonly navigation?: AreaNavigation;
  /** Optional notice above the header (used only by design previews). */
  readonly banner?: ReactNode;
  readonly canSignOut?: boolean;
}

export function CandidateShell({
  viewer,
  children,
  navigation: nav = candidateNavigation,
  banner,
  canSignOut = true,
}: CandidateShellProps) {
  const mainItems = nav.sections.flatMap((section) => section.items);
  const utility = (segment: string) => {
    const item = findItem(nav, segment);
    if (!item) throw new Error(`Missing candidate utility "${segment}" in navigation config.`);
    return { href: hrefFor(nav, item), label: item.label, icon: item.icon };
  };
  const search = utility("search");
  const inbox = utility("inbox");
  const notifications = utility("notifications");
  const profile = utility("profile");

  return (
    <div data-experience="candidate" className="bg-canvas flex min-h-dvh flex-col">
      <SkipLink />
      <header className="bg-card border-border sticky top-0 z-40 border-b shadow-xs">
        {banner}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
          <Link href={nav.basePath} className="shrink-0 rounded-lg">
            <Logo variant="full" className="max-sm:[&>span:last-child]:sr-only" />
          </Link>

          <nav aria-label="Candidate" className="hidden items-center gap-0.5 lg:flex">
            <ul className="flex items-center gap-0.5">
              {mainItems.map((item) => (
                <li key={item.id}>
                  <AreaNavLink
                    href={hrefFor(nav, item)}
                    basePath={nav.basePath}
                    label={item.label}
                    icon={item.icon}
                    variant="top"
                  />
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-1">
            <IconLink href={search.href} label={search.label} icon={search.icon} />
            <IconLink href={inbox.href} label={inbox.label} icon={inbox.icon} />
            <IconLink
              href={notifications.href}
              label={notifications.label}
              icon={notifications.icon}
            />
            <AccountMenu
              viewer={viewer}
              canSignOut={canSignOut}
              triggerClassName="hover:bg-muted ms-1 flex min-h-(--target-min) items-center gap-1.5 rounded-full py-1 ps-1 pe-2"
              trigger={
                <>
                  <Avatar size="sm" decorative />
                  <Icon name="chevron-down" className="text-muted-foreground size-3.5" />
                </>
              }
              link={{ label: profile.label, href: profile.href, icon: profile.icon }}
            />
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 pb-24 outline-none lg:pb-0">
        <div className="mx-auto flex max-w-7xl flex-col gap-(--density-section-gap) px-4 py-8">
          {children}
        </div>
      </main>

      <nav
        aria-label="Candidate mobile"
        className="bg-card border-border fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg items-stretch px-1">
          {mainItems.map((item) => (
            <li key={item.id} className="flex flex-1">
              <AreaNavLink
                href={hrefFor(nav, item)}
                basePath={nav.basePath}
                label={item.label}
                icon={item.icon}
                variant="bottom"
              />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
