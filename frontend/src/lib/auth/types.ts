/** Shapes returned by the backend (docs/package-2a/API_V1.md). */

export interface OrganizationSummary {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
}

export interface Me {
  readonly id: string;
  readonly email: string;
  readonly full_name: string;
  readonly email_verified: boolean;
  readonly is_candidate: boolean;
  readonly platform_role: "platform_admin" | null;
  readonly mfa: {
    readonly required: boolean;
    readonly enrolled: boolean;
    readonly verified: boolean;
  };
  readonly memberships: readonly {
    readonly id: string;
    readonly organization: OrganizationSummary;
    readonly role: string;
    readonly status: string;
  }[];
  readonly active_organization: OrganizationSummary | null;
  readonly access: {
    readonly career: boolean;
    readonly employer: boolean;
    readonly admin: boolean;
  };
}

export type SessionState =
  | { readonly state: "anonymous" }
  | { readonly state: "authenticated"; readonly me: Me }
  | { readonly state: "unavailable" };

/** Display data for the signed-in account shown in a shell's account menu. */
export interface Viewer {
  readonly fullName: string;
  readonly email: string;
}
