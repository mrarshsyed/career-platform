import Link from "next/link";
import { publicNavigation } from "@/config/navigation";
import { Logo } from "@/design-system/brand/logo";
import { buttonClasses } from "../ui/button";
import { PublicMobileMenu } from "./public-mobile-menu";

/**
 * Public website header (reference: candidate Landing header). Sign-in and
 * registration are not offered: they do not exist until Packages 2–3.
 */
export function PublicHeader() {
  return (
    <header className="bg-background/90 border-border/80 sticky top-0 z-50 border-b backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="rounded-lg">
          <Logo variant="full" />
        </Link>
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-6">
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
        <div className="flex items-center gap-2">
          <Link
            href="/#availability"
            className={buttonClasses({ size: "sm", className: "hidden sm:inline-flex" })}
          >
            Get started
          </Link>
          <PublicMobileMenu items={publicNavigation} />
        </div>
      </div>
    </header>
  );
}
