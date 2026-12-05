"use client";

/**
 * The CV path's first two steps: upload and review of the extraction draft.
 * Checkpoint 2 (docs/package-3/CV_PIPELINE.md) fills these in. Manual entry stays
 * available from every state.
 */
import type { ReactNode, SubmitEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { Profile } from "./api";

export interface CvStepProps {
  readonly step: string;
  readonly profile: Profile;
  readonly onProfileChanged: () => Promise<void>;
  readonly onSwitchToManual: () => void;
  readonly navigation: ReactNode;
  readonly onNavigate: (event: SubmitEvent<HTMLFormElement>) => void;
}

export function CvSteps({ onSwitchToManual, navigation, onNavigate }: CvStepProps) {
  return (
    <div className="flex flex-col gap-5">
      <Alert tone="info" title="CV upload is not available yet">
        You can enter your details yourself instead.
      </Alert>
      <Button type="button" variant="secondary" className="self-start" onClick={onSwitchToManual}>
        Enter details manually
      </Button>
      <form onSubmit={onNavigate} noValidate>
        {navigation}
      </form>
    </div>
  );
}
