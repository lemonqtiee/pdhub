import type { Role } from "./types";

export type ViewId = "resources" | "officers" | "deployment" | "finance" | "members";

export const NAV: { id: ViewId; label: string }[] = [
  { id: "resources", label: "Resources" },
  { id: "officers", label: "Officers" },
  { id: "deployment", label: "Deployment" },
  { id: "finance", label: "Finance" },
  { id: "members", label: "Members" },
];

/** Which screens each role can open. Admins see Finance only as a locked screen. Members exists only with real logins. */
export const ACCESS: Record<Role, ViewId[]> = {
  admin: ["resources", "officers", "deployment", "finance", "members"],
  officer: ["resources"],
  finance: ["resources", "finance"],
};

export const ROLES: { id: Role; label: string }[] = [
  { id: "admin", label: "Admin" },
  { id: "officer", label: "Officer" },
  { id: "finance", label: "Finance" },
];
