"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  JobForm,
  emptyJobFormState,
  jobFormToPayload,
  type JobFormFieldErrors,
  type JobFormState,
} from "@/components/jobs/JobForm";
import { ProfileReviewSummary } from "@/components/ui/ProfileReviewSummary";
import { MultiStepWizard, type WizardStep } from "@/components/ui/MultiStepWizard";
import { WizardFormFooter } from "@/components/ui/WizardFormFooter";
import { JOB_CATEGORIES } from "@/types/job";

const STEPS: WizardStep[] = [
  { id: "basics", title: "Job basics", description: "Title & category" },
  { id: "requirements", title: "Project requirements", description: "Deliverables" },
  { id: "budget", title: "Budget & timeline", description: "Dates & budget" },
  { id: "location", title: "Locations", description: "Shoot site" },
  { id: "review", title: "Review & submit", description: "Draft or approval" },
];

function formatLocation(form: JobFormState): string {
  const parts = [
    form.locationLabel,
    form.locationCity,
    form.locationRegion,
    form.locationCountry,
  ].filter((p) => p.trim());
  return parts.join(", ") || "—";
}

function formatBudget(form: JobFormState): string {
  if (form.budgetMin && form.budgetMax) {
    return `$${form.budgetMin} – $${form.budgetMax} USD`;
  }
  if (form.budgetMin) return `From $${form.budgetMin} USD`;
  if (form.budgetMax) return `Up to $${form.budgetMax} USD`;
  return "—";
}

function validateStepFields(
  step: number,
  form: JobFormState,
): JobFormFieldErrors {
  const errors: JobFormFieldErrors = {};
  if (step === 0) {
    if (!form.title.trim()) errors.title = "Job title is required.";
    if (!form.description.trim()) errors.description = "Description is required.";
    if (!form.category) errors.category = "Select a category.";
  }
  if (step === 3 && !form.locationLabel.trim()) {
    errors.locationLabel = "Location (site name or address) is required.";
  }
  return errors;
}

function firstFieldErrorStep(form: JobFormState): number | null {
  for (let i = 0; i < STEPS.length - 1; i++) {
    if (Object.keys(validateStepFields(i, form)).length > 0) return i;
  }
  return null;
}

export function JobPostForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<JobFormState>(emptyJobFormState);
  const [fieldErrors, setFieldErrors] = useState<JobFormFieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function patchForm(patch: Partial<JobFormState>) {
    setForm((f) => ({ ...f, ...patch }));
    setFieldErrors({});
    setApiError(null);
  }

  async function createJob() {
    const badStep = firstFieldErrorStep(form);
    if (badStep !== null) {
      setStep(badStep);
      setFieldErrors(validateStepFields(badStep, form));
      throw new Error("Fix the highlighted fields before continuing.");
    }

    const res = await fetch("/api/client/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(jobFormToPayload(form)),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error ?? "Failed to create job.");
    }
    return data.job.id as string;
  }

  async function handleSaveDraft() {
    setApiError(null);
    setLoading(true);
    try {
      const id = await createJob();
      router.push(`/dashboard/client/jobs/${id}`);
      router.refresh();
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to save draft.";
      if (!message.includes("highlighted fields")) {
        setApiError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    setApiError(null);
    setLoading(true);
    try {
      const id = await createJob();
      const submitRes = await fetch(`/api/client/jobs/${id}/submit`, {
        method: "POST",
      });
      const submitData = await submitRes.json();
      if (!submitRes.ok) {
        throw new Error(submitData.error ?? "Failed to submit job.");
      }
      router.push("/dashboard/client/jobs?submitted=1");
      router.refresh();
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to submit job.";
      if (!message.includes("highlighted fields")) {
        setApiError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  function goNext() {
    const errors = validateStepFields(step, form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setApiError(null);
      return;
    }
    setFieldErrors({});
    setApiError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goBack() {
    setFieldErrors({});
    setApiError(null);
    setStep((s) => Math.max(s - 1, 0));
  }

  const categoryLabel =
    JOB_CATEGORIES.find((c) => c.id === form.category)?.label ?? form.category;

  return (
    <MultiStepWizard
      steps={STEPS}
      currentStep={step}
      footer={
        <WizardFormFooter
          step={step}
          totalSteps={STEPS.length}
          onBack={goBack}
          onNext={goNext}
          onSubmit={() => void handleSubmit()}
          onSaveDraft={() => void handleSaveDraft()}
          loading={loading}
          submitLabel="Submit for approval"
          error={apiError}
        />
      }
    >
      {step === 0 ? (
        <JobForm
          form={form}
          onChange={patchForm}
          section="basics"
          disabled={loading}
          fieldErrors={fieldErrors}
        />
      ) : null}
      {step === 1 ? (
        <JobForm
          form={form}
          onChange={patchForm}
          section="requirements"
          disabled={loading}
          fieldErrors={fieldErrors}
        />
      ) : null}
      {step === 2 ? (
        <JobForm
          form={form}
          onChange={patchForm}
          section="budget"
          disabled={loading}
          fieldErrors={fieldErrors}
        />
      ) : null}
      {step === 3 ? (
        <JobForm
          form={form}
          onChange={patchForm}
          section="location"
          disabled={loading}
          fieldErrors={fieldErrors}
        />
      ) : null}
      {step === 4 ? (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Review your job before saving as a draft or submitting for admin approval.
            You can edit drafts until they are approved.
          </p>
          <ProfileReviewSummary
            rows={[
              { label: "Title", value: form.title },
              { label: "Category", value: categoryLabel || "—" },
              {
                label: "Description",
                value:
                  form.description.length > 120
                    ? `${form.description.slice(0, 120)}…`
                    : form.description,
              },
              {
                label: "Requirements",
                value: form.requirements || "—",
              },
              { label: "Budget", value: formatBudget(form) },
              {
                label: "Location",
                value: formatLocation(form),
              },
            ]}
          />
        </div>
      ) : null}
    </MultiStepWizard>
  );
}
