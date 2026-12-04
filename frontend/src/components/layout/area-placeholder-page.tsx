import { findItem, type AreaNavigation } from "@/config/navigation";
import { UnavailableState } from "../states/status-state";
import { Badge } from "../ui/badge";
import { PageHeader } from "../ui/page-header";

/**
 * The page rendered for every navigation destination whose module is not
 * built yet. It shows the destination's name and an explicit unavailable
 * state, never sample data.
 */
export function AreaPlaceholderPage({
  navigation,
  segment,
}: {
  navigation: AreaNavigation;
  segment: string;
}) {
  const item = findItem(navigation, segment);
  if (!item) throw new Error(`Unknown ${navigation.area} segment "${segment}".`);
  const breadcrumbs = [
    { label: navigation.label, href: navigation.basePath },
    { label: item.label },
  ];
  return (
    <>
      <PageHeader
        title={item.label}
        description={item.summary}
        breadcrumbs={segment ? breadcrumbs : undefined}
        meta={<Badge tone="warning">Not available yet</Badge>}
      />
      <UnavailableState feature={item.label} plannedPackage={item.plannedPackage} />
    </>
  );
}
