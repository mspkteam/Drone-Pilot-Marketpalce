import type { JobCategoryId } from "@/types/job";
import { validateBookingWindow } from "@/lib/bookings/booking-window";
import { formatIsoDateForDisplay } from "@/lib/format/date";
import {
  POST_PROJECT_DELIVERABLES,
  POST_PROJECT_PRIORITIES,
  POST_PROJECT_QUOTE_TYPES,
  POST_PROJECT_SERVICES,
  emptyPostProjectLocation,
  type PostProjectDeliverable,
  type PostProjectFormState,
  type PostProjectLocation,
  type PostProjectPriority,
  type PostProjectQuoteType,
  type PostProjectServiceId,
} from "@/lib/client/post-project-constants";
import {
  extractPostProjectMetadata,
  type JobPostProjectMetadata,
} from "@/lib/jobs/post-project-metadata";

export {
  POST_PROJECT_DELIVERABLES,
  POST_PROJECT_OFF_PLATFORM_ACKNOWLEDGMENT,
  POST_PROJECT_PRIORITIES,
  POST_PROJECT_QUOTE_TYPES,
  POST_PROJECT_SERVICES,
  emptyPostProjectLocation,
  emptyPostProjectTravelExpenses,
  initialPostProjectFormState,
  type PostProjectDeliverable,
  type PostProjectFormState,
  type PostProjectLocation,
  type PostProjectPriority,
  type PostProjectQuoteType,
  type PostProjectServiceId,
  type PostProjectTravelExpenses,
} from "@/lib/client/post-project-constants";

export const POST_PROJECT_STEPS = [
  { id: "service", label: "Service", shortLabel: "Service" },
  { id: "location", label: "Location", shortLabel: "Location" },
  { id: "requirements", label: "Requirements", shortLabel: "Reqs" },
  { id: "budget", label: "Budget & Timeline", shortLabel: "Budget" },
  { id: "review", label: "Review", shortLabel: "Review" },
] as const;

export type PostProjectStepId = (typeof POST_PROJECT_STEPS)[number]["id"];

export function postProjectStepSubtitle(step: number): string {
  const total = POST_PROJECT_STEPS.length;
  const current = POST_PROJECT_STEPS[step];
  return `Step ${step + 1} of ${total} · ${current?.label ?? ""}`;
}

export function serviceLabel(serviceId: PostProjectServiceId | ""): string {
  if (!serviceId) return "—";
  return POST_PROJECT_SERVICES.find((s) => s.id === serviceId)?.label ?? "—";
}

export function serviceCategory(serviceId: PostProjectServiceId | ""): JobCategoryId {
  const found = POST_PROJECT_SERVICES.find((s) => s.id === serviceId);
  return (found?.category ?? "other") as JobCategoryId;
}

export function formatPostProjectLocation(locations: PostProjectLocation[]): string {
  const primary = locations[0];
  if (!primary) return "—";
  const parts = [primary.city, primary.state, primary.country].filter((p) => p.trim());
  if (parts.length) return parts.join(", ");
  if (primary.address.trim()) return primary.address;
  return "—";
}

function formatTravelExpenseAmount(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const amount = Number(trimmed);
  if (Number.isNaN(amount)) return trimmed;
  return `$${amount.toLocaleString()}`;
}

export type PostProjectTravelSummaryItem = {
  label: string;
  value: string;
  wide?: boolean;
};

export function buildPostProjectTravelSummary(
  form: PostProjectFormState,
): PostProjectTravelSummaryItem[] {
  if (form.coverTravelExpenses === null) return [];

  const covered = form.coverTravelExpenses;
  // When travel is not covered, do not show lodging/transport amount cards
  // (those inputs were never collected — QA step-bleed).
  if (!covered) {
    return [
      { label: "TRAVEL REQUIRED", value: "No" },
      {
        label: "TRAVEL EXPENSES",
        value: "Not covered by client",
        wide: true,
      },
    ];
  }

  const lodgingAmount = formatTravelExpenseAmount(form.travelExpenses.lodging);
  const transportAmount = formatTravelExpenseAmount(
    form.travelExpenses.groundTransport,
  );

  return [
    { label: "TRAVEL REQUIRED", value: "Yes" },
    {
      label: "LODGING",
      value: lodgingAmount ?? "Not Included",
    },
    {
      label: "TRANSPORTATION",
      value: transportAmount ?? "Client to Provide",
    },
    {
      label: "TRAVEL EXPENSES",
      value: "Covered by Client",
      wide: true,
    },
  ];
}

export function formatPostProjectBudget(form: PostProjectFormState): string {
  if (form.quoteType === "fixed_budget") {
    const min = form.budgetMin.trim();
    const max = form.budgetMax.trim();
    if (min && max) {
      const minNum = Number(min).toLocaleString();
      const maxNum = Number(max).toLocaleString();
      return `$${minNum} - $${maxNum}`;
    }
    if (min || max) {
      const sole = Number(min || max).toLocaleString();
      return `$${sole}`;
    }
  }
  if (form.quoteType === "pilot_quotes") return "Pilot proposals";
  return "—";
}

export function formatPostProjectDeadline(form: PostProjectFormState): string {
  if (form.deadline.trim()) return formatIsoDateForDisplay(form.deadline);
  if (form.completionDate.trim()) return formatIsoDateForDisplay(form.completionDate);
  return "Flexible";
}

export type PostProjectFieldErrors = Partial<
  Record<
    | "serviceId"
    | "location"
    | "deliverables"
    | "quoteType"
    | "priority"
    | "coverTravelExpenses"
    | "budgetMin"
    | "budgetMax"
    | "completionDate"
    | "deadline"
    | "termsAcknowledged",
    string
  >
>;

export function validatePostProjectStepFields(
  step: number,
  form: PostProjectFormState,
): PostProjectFieldErrors {
  const errors: PostProjectFieldErrors = {};
  if (step === 0 && !form.serviceId) {
    errors.serviceId = "Select a service type to continue.";
  }
  if (step === 1) {
    const primary = form.locations[0];
    if (!primary?.address.trim() && !primary?.city.trim()) {
      errors.location = "Add a project address or city.";
    }
  }
  if (step === 2 && form.deliverables.length === 0) {
    errors.deliverables = "Select at least one deliverable.";
  }
  if (step === 3) {
    if (!form.quoteType) {
      errors.quoteType = "Select how you would like to receive quotes.";
    }
    if (!form.priority) {
      errors.priority = "Select a project priority.";
    }
    if (form.coverTravelExpenses === null) {
      errors.coverTravelExpenses =
        "Select whether you will cover pilot travel expenses.";
    }
    if (form.quoteType === "fixed_budget") {
      if (!form.budgetMin.trim()) {
        errors.budgetMin = "Enter a minimum budget.";
      }
      if (!form.budgetMax.trim()) {
        errors.budgetMax = "Enter a maximum budget.";
      }
    }
    if (!form.deadline.trim()) {
      errors.deadline = "Select a project deadline.";
    }
    if (!form.completionDate.trim()) {
      errors.completionDate = "Select an expected completion date.";
    }
    if (
      form.deadline &&
      form.completionDate &&
      form.completionDate < form.deadline
    ) {
      errors.completionDate =
        "Expected completion date cannot be before the project deadline.";
    }
    const completionWindowError = validateBookingWindow(
      form.completionDate || null,
    );
    const deadlineWindowError = validateBookingWindow(form.deadline || null);
    if (deadlineWindowError) {
      errors.deadline = deadlineWindowError;
    }
    if (completionWindowError && !errors.completionDate) {
      errors.completionDate = completionWindowError;
    }
  }
  return errors;
}

export function validatePostProjectStep(
  step: number,
  form: PostProjectFormState,
): string | null {
  const fields = validatePostProjectStepFields(step, form);
  return Object.values(fields)[0] ?? null;
}

export function validatePostProjectSubmit(form: PostProjectFormState): string | null {
  for (let i = 0; i < POST_PROJECT_STEPS.length - 1; i++) {
    const stepError = validatePostProjectStep(i, form);
    if (stepError) return stepError;
  }
  if (!form.termsAcknowledged) {
    return "Acknowledge the terms and conditions before submitting.";
  }
  return null;
}

export function postProjectToJobPayload(form: PostProjectFormState) {
  const service = serviceLabel(form.serviceId);
  const primary = form.locations[0] ?? emptyPostProjectLocation();
  const deliverablesLine = form.deliverables.join(", ");
  const meta = [
    form.quoteType ? `Quote type: ${form.quoteType.replace("_", " ")}` : null,
    form.priority ? `Priority: ${form.priority}` : null,
    form.completionDate
      ? `Completion target: ${formatIsoDateForDisplay(form.completionDate)}`
      : null,
    form.locations.length > 1
      ? `Additional locations: ${form.locations.length - 1}`
      : null,
    form.coverTravelExpenses === true ? "Client covers pilot travel expenses." : null,
    form.coverTravelExpenses === false ? "Pilot travel expenses not covered by client." : null,
  ]
    .filter(Boolean)
    .join("\n");

  const descriptionParts = [
    `Client posted a ${service} mission via the project wizard.`,
    deliverablesLine ? `Deliverables requested: ${deliverablesLine}.` : null,
    form.specialRequirements.trim() || null,
    meta || null,
  ].filter(Boolean);

  const requirementsParts = [
    deliverablesLine ? `Deliverables: ${deliverablesLine}` : null,
    form.specialRequirements.trim() || null,
  ].filter(Boolean);

  const postProject = extractPostProjectMetadata(form);

  return {
    title: `${service} mission`,
    description: descriptionParts.join(" ").slice(0, 2000),
    category: serviceCategory(form.serviceId),
    locationLabel: primary.address.trim() || primary.city.trim() || "Project site",
    locationCity: primary.city.trim() || null,
    locationRegion: primary.state.trim() || null,
    locationCountry: primary.country.trim() || null,
    scheduledDate: form.deadline.trim() || form.completionDate.trim() || null,
    budgetMin:
      form.quoteType === "fixed_budget" && form.budgetMin.trim()
        ? Number(form.budgetMin)
        : null,
    budgetMax:
      form.quoteType === "fixed_budget" && form.budgetMax.trim()
        ? Number(form.budgetMax)
        : null,
    requirements: requirementsParts.join("\n") || null,
    currency: "USD",
    postProject,
  };
}

export type PostProjectJobPayload = ReturnType<typeof postProjectToJobPayload>;
export type { JobPostProjectMetadata };
