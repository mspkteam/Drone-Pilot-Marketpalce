/** Structured pilot delivery package brief (stored in BookingDelivery.notes). */

export type DeliveryPackageDraft = {
  summary: string;
  flightDate: string;
  equipment: string;
  coverage: string;
  clientNotes: string;
};

export const EMPTY_DELIVERY_PACKAGE: DeliveryPackageDraft = {
  summary: "",
  flightDate: "",
  equipment: "",
  coverage: "",
  clientNotes: "",
};

export function composeDeliveryPackageNotes(draft: DeliveryPackageDraft): string {
  return [
    "DELIVERY PACKAGE",
    "",
    `Summary: ${draft.summary.trim()}`,
    draft.flightDate.trim()
      ? `Flight / capture date: ${draft.flightDate.trim()}`
      : null,
    draft.equipment.trim() ? `Equipment: ${draft.equipment.trim()}` : null,
    "",
    "Coverage & assets:",
    draft.coverage.trim() || "—",
    "",
    "Notes for client:",
    draft.clientNotes.trim() || "—",
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function validateDeliveryPackage(draft: DeliveryPackageDraft):
  | { ok: true; notes: string }
  | {
      ok: false;
      field: "summary" | "coverage" | "equipment";
      error: string;
    } {
  if (draft.summary.trim().length < 8) {
    return {
      ok: false,
      field: "summary",
      error: "Add a short package summary so the client knows what you delivered.",
    };
  }
  if (draft.coverage.trim().length < 12) {
    return {
      ok: false,
      field: "coverage",
      error: "Describe coverage and assets included (angles, stills, clips, formats).",
    };
  }
  if (draft.equipment.trim().length < 3) {
    return {
      ok: false,
      field: "equipment",
      error: "List the aircraft / camera kit used for this delivery.",
    };
  }
  return { ok: true, notes: composeDeliveryPackageNotes(draft) };
}

export type ParsedDeliveryPackage = {
  structured: true;
  summary: string | null;
  flightDate: string | null;
  equipment: string | null;
  coverage: string | null;
  clientNotes: string | null;
} | {
  structured: false;
  raw: string;
};

export function parseDeliveryPackageNotes(
  raw: string | null | undefined,
): ParsedDeliveryPackage {
  const text = (raw ?? "").trim();
  if (!text) {
    return { structured: false, raw: "" };
  }
  if (!text.startsWith("DELIVERY PACKAGE")) {
    return { structured: false, raw: text };
  }

  const summary = text.match(/^Summary:\s*(.+)$/m)?.[1]?.trim() ?? null;
  const flightDate =
    text.match(/^Flight \/ capture date:\s*(.+)$/m)?.[1]?.trim() ?? null;
  const equipment = text.match(/^Equipment:\s*(.+)$/m)?.[1]?.trim() ?? null;
  const coverage =
    text
      .split(/Coverage & assets:\s*/i)[1]
      ?.split(/Notes for client:\s*/i)[0]
      ?.trim() ?? null;
  const clientNotes =
    text.split(/Notes for client:\s*/i)[1]?.trim() ?? null;

  return {
    structured: true,
    summary,
    flightDate,
    equipment,
    coverage: coverage === "—" ? null : coverage,
    clientNotes: clientNotes === "—" ? null : clientNotes,
  };
}

export function deliveryPackageDraftFromNotes(
  raw: string | null | undefined,
): DeliveryPackageDraft {
  const parsed = parseDeliveryPackageNotes(raw);
  if (!parsed.structured) {
    return {
      ...EMPTY_DELIVERY_PACKAGE,
      clientNotes: parsed.raw,
    };
  }
  return {
    summary: parsed.summary ?? "",
    flightDate: parsed.flightDate ?? "",
    equipment: parsed.equipment ?? "",
    coverage: parsed.coverage ?? "",
    clientNotes: parsed.clientNotes ?? "",
  };
}
