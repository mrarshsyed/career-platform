import { publicEnv } from "@/config/env";

/**
 * DEVELOPMENT PLACEHOLDER: Milestone 1.1 foundation verification page.
 *
 * This is not a product screen and is not part of the design reference.
 * It only proves that the App Router, strict TypeScript, path aliases,
 * environment configuration and Tailwind CSS work together. It will be
 * replaced when the public website is migrated (Milestone 1.7).
 */
export default function FoundationVerificationPage() {
  const checks = [
    "Next.js App Router renders a server component",
    "Strict TypeScript and the @/* path alias resolve",
    "Tailwind CSS utilities are applied",
    "Typed public environment configuration is loaded",
  ];

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-16">
      <p
        role="note"
        className="border-warning-border bg-warning-surface text-warning-surface-foreground rounded-md border px-4 py-3 text-sm font-medium"
      >
        Development placeholder. Not a product screen. No authentication, data or AI features exist
        in this build.
      </p>

      <h1 className="text-3xl font-semibold tracking-tight">Frontend foundation verification</h1>

      <p className="text-muted-foreground">
        Milestone 1.1 scaffold. If this page is styled, the foundation is working.
      </p>

      <ul className="text-muted-foreground list-disc space-y-1 ps-6">
        {checks.map((check) => (
          <li key={check}>{check}</li>
        ))}
      </ul>

      <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="font-medium">Environment</dt>
        <dd data-testid="app-environment">{publicEnv.appEnvironment}</dd>
      </dl>
    </main>
  );
}
