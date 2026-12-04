import { NotFoundState } from "@/components/states/status-state";

/** 404 inside a shell preview. The HTTP status is 404 (Next.js not-found). */
export default function ShellPreviewNotFound() {
  return <NotFoundState headingLevel={1} />;
}
