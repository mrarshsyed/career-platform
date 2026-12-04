import { hrefFor, type AreaNavigation } from "@/config/navigation";
import { AreaNavLink } from "./nav-link";

/** Grouped vertical navigation for the employer and Super Admin workspaces. */
export function SidebarNav({
  navigation,
  label,
  onNavigate,
}: {
  navigation: AreaNavigation;
  label: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label={label} className="flex flex-col gap-5">
      {navigation.sections.map((section) => (
        <div key={section.id} className="flex flex-col gap-1">
          {section.label && (
            <h2 className="text-label-sm text-subtle-foreground px-3 pb-1 font-semibold tracking-wider uppercase">
              {section.label}
            </h2>
          )}
          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => (
              <li key={item.id}>
                <AreaNavLink
                  href={hrefFor(navigation, item)}
                  basePath={navigation.basePath}
                  label={item.label}
                  icon={item.icon}
                  variant="sidebar"
                  unavailable={item.status === "unavailable"}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
