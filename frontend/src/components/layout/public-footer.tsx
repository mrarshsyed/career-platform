import { brand } from "@/config/brand";
import { publicNavigation } from "@/config/navigation";
import { Logo } from "@/design-system/brand/logo";
import Link from "next/link";

/**
 * Public website footer. Legal pages, contact details and social links are not
 * shown: they are pending owner decisions (brand, legal policies).
 */
export function PublicFooter() {
  return (
    <footer className="border-border bg-background border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="flex max-w-sm flex-col gap-3">
          <Logo variant="full" />
          <p className="text-body-sm text-muted-foreground">
            An AI career platform in development. Not yet open to candidates or employers.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {publicNavigation.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="text-body-sm text-muted-foreground hover:text-foreground rounded-sm"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-border border-t">
        <p className="text-body-xs text-subtle-foreground mx-auto max-w-7xl px-4 py-4 sm:px-6">
          {brand.status === "temporary"
            ? `${brand.name} is a temporary working name. Pre-release build.`
            : brand.name}
        </p>
      </div>
    </footer>
  );
}
