export type PersonnelStatusTone = "success" | "pending" | "danger";

export type PersonnelRow = {
  id: string;
  displayId: string;
  name: string;
  role: string;
  /** Role only: Pilot | Instructor | org officer | Client — never a grade. */
  roleLabel: string;
  roleFilter: string;
  /** Membership grade (A-1…A-10) for pilots; null for officers/clients. */
  gradeLabel: string | null;
  /** Moderator/Admin org appointment — platform officer, not marketplace pilot. */
  isPlatformOfficer: boolean;
  region: string;
  /** Wing titles joined with ·, or "None" / "—" */
  wingsLabel: string;
  statusLabel: string;
  statusTone: PersonnelStatusTone;
  /** 0–100 when status is deactivated; null otherwise. */
  graceElapsedPercent: number | null;
  joinedAt: string;
  joinedLabel: string;
  viewHref: string;
  editHref: string | null;
  /** Admin / Moderator — Super Admin may delete these. */
  isManagementUser: boolean;
};

export type PersonnelStatCard = {
  label: string;
  value: string;
  subtext: string;
  subtextTone?: "success" | "muted";
};

export type PersonnelDirectoryData = {
  rows: PersonnelRow[];
  stats: PersonnelStatCard[];
  usingMockRows: boolean;
};
