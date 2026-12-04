"use client";

import { RouteError } from "@/components/states/route-error";

export default function AreaError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError {...props} />;
}
