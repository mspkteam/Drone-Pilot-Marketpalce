/** Structured client revision request (composed into BookingDelivery.clientFeedback). */

export const REVISION_REASON_OPTIONS = [
  {
    id: "quality",
    label: "Quality issues",
    hint: "Focus, exposure, noise, or finish quality",
  },
  {
    id: "missing",
    label: "Missing assets",
    hint: "Files, angles, or deliverables not included",
  },
  {
    id: "brief",
    label: "Off brief / scope",
    hint: "Does not match the agreed job brief",
  },
  {
    id: "branding",
    label: "Branding / graphics",
    hint: "Colors, logos, titles, or overlays",
  },
  {
    id: "coverage",
    label: "Coverage / framing",
    hint: "Wrong area, altitude, or composition",
  },
  {
    id: "other",
    label: "Other",
    hint: "Anything else the pilot should address",
  },
] as const;

export type RevisionReasonId = (typeof REVISION_REASON_OPTIONS)[number]["id"];

export const REVISION_PRIORITY_OPTIONS = [
  {
    id: "standard",
    label: "Standard",
    hint: "Address in the normal turnaround",
  },
  {
    id: "urgent",
    label: "Urgent",
    hint: "Needed quickly to keep the mission on schedule",
  },
] as const;

export type RevisionPriorityId =
  (typeof REVISION_PRIORITY_OPTIONS)[number]["id"];

export type RevisionRequestDraft = {
  reasons: RevisionReasonId[];
  priority: RevisionPriorityId;
  changes: string;
  acceptance: string;
};

export function composeRevisionFeedback(draft: RevisionRequestDraft): string {
  const reasonLabels = REVISION_REASON_OPTIONS.filter((option) =>
    draft.reasons.includes(option.id),
  ).map((option) => option.label);
  const priority =
    REVISION_PRIORITY_OPTIONS.find((option) => option.id === draft.priority)
      ?.label ?? "Standard";

  return [
    "REVISION REQUEST",
    "",
    `Priority: ${priority}`,
    `Reasons: ${reasonLabels.join(" · ") || "Other"}`,
    "",
    "What to change:",
    draft.changes.trim(),
    "",
    "Accepted when:",
    draft.acceptance.trim(),
  ].join("\n");
}

export function validateRevisionRequest(draft: RevisionRequestDraft): {
  ok: true;
  feedback: string;
} | {
  ok: false;
  field: "reasons" | "changes" | "acceptance";
  error: string;
} {
  if (draft.reasons.length === 0) {
    return {
      ok: false,
      field: "reasons",
      error: "Select at least one reason so the pilot knows what category to fix.",
    };
  }
  if (draft.changes.trim().length < 12) {
    return {
      ok: false,
      field: "changes",
      error: "Describe the specific changes you need (at least a short sentence).",
    };
  }
  if (draft.acceptance.trim().length < 8) {
    return {
      ok: false,
      field: "acceptance",
      error: "State what “done” looks like so the pilot can resubmit correctly.",
    };
  }
  return { ok: true, feedback: composeRevisionFeedback(draft) };
}

export type ParsedRevisionFeedback = {
  structured: true;
  priority: string | null;
  reasons: string | null;
  changes: string | null;
  acceptance: string | null;
} | {
  structured: false;
  raw: string;
};

/** Best-effort parse of composed revision feedback for display. */
export function parseRevisionFeedback(raw: string): ParsedRevisionFeedback {
  const text = raw.trim();
  if (!text.startsWith("REVISION REQUEST")) {
    return { structured: false, raw: text };
  }

  const priority = text.match(/^Priority:\s*(.+)$/m)?.[1]?.trim() ?? null;
  const reasons = text.match(/^Reasons:\s*(.+)$/m)?.[1]?.trim() ?? null;
  const changes =
    text
      .split(/What to change:\s*/i)[1]
      ?.split(/Accepted when:\s*/i)[0]
      ?.trim() ?? null;
  const acceptance =
    text.split(/Accepted when:\s*/i)[1]?.trim() ?? null;

  return {
    structured: true,
    priority,
    reasons,
    changes,
    acceptance,
  };
}
