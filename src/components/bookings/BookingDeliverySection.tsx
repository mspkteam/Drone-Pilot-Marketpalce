"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FieldError } from "@/components/ui/FieldError";
import type { BookingActor } from "@/lib/bookings/status";
import {
  DELIVERY_MAX_REVISION_REFS,
} from "@/lib/deliveries/constants";
import {
  deliveryPackageDraftFromNotes,
  EMPTY_DELIVERY_PACKAGE,
  parseDeliveryPackageNotes,
  validateDeliveryPackage,
  type DeliveryPackageDraft,
} from "@/lib/deliveries/delivery-package";
import {
  parseRevisionFeedback,
  REVISION_PRIORITY_OPTIONS,
  REVISION_REASON_OPTIONS,
  validateRevisionRequest,
  type RevisionPriorityId,
  type RevisionReasonId,
  type RevisionRequestDraft,
} from "@/lib/deliveries/revision-request";
import type {
  BookingDeliveryDto,
  DeliveryItem,
  DeliveryStatus,
} from "@/types/delivery";
import type { BookingStatus } from "@/types/booking";

type BookingDeliverySectionProps = {
  bookingId: string;
  bookingStatus: BookingStatus;
  actor: BookingActor;
};

type FieldErrors = {
  linkUrl?: string;
  reasons?: string;
  changes?: string;
  acceptance?: string;
  feedback?: string;
  deliverables?: string;
  file?: string;
  summary?: string;
  coverage?: string;
  equipment?: string;
  revisionFiles?: string;
  form?: string;
};

const EMPTY_REVISION: RevisionRequestDraft = {
  reasons: [],
  priority: "standard",
  changes: "",
  acceptance: "",
};

function statusLabel(status: DeliveryStatus | null): string {
  switch (status) {
    case "submitted":
      return "Awaiting client review";
    case "approved":
      return "Approved";
    case "rejected":
      return "Revisions requested";
    case "draft":
    default:
      return "Draft";
  }
}

function splitItems(items: DeliveryItem[]) {
  const deliverables = items.filter(
    (item) => item.purpose !== "revision_reference",
  );
  const revisionRefs = items.filter(
    (item) => item.purpose === "revision_reference",
  );
  return { deliverables, revisionRefs };
}

export function BookingDeliverySection({
  bookingId,
  bookingStatus,
  actor,
}: BookingDeliverySectionProps) {
  const router = useRouter();
  const apiBase =
    actor === "pilot" ? "/api/pilot/bookings" : "/api/client/bookings";
  const [delivery, setDelivery] = useState<BookingDeliveryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [packageDraft, setPackageDraft] = useState<DeliveryPackageDraft>(
    EMPTY_DELIVERY_PACKAGE,
  );
  const [revisionMode, setRevisionMode] = useState(false);
  const [revisionDraft, setRevisionDraft] =
    useState<RevisionRequestDraft>(EMPTY_REVISION);
  const [revisionFiles, setRevisionFiles] = useState<File[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadDelivery() {
      try {
        const res = await fetch(`${apiBase}/${bookingId}/delivery`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (cancelled) return;
        setDelivery(data.delivery ?? null);
        setPackageDraft(
          deliveryPackageDraftFromNotes(data.delivery?.notes ?? null),
        );
        setFieldErrors({});
      } catch {
        if (!cancelled) {
          setFieldErrors({ form: "Failed to load deliverables." });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    setLoading(true);
    void loadDelivery();

    function onVisible() {
      if (document.visibilityState === "visible") void loadDelivery();
    }
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [apiBase, bookingId]);

  const canPilotEdit =
    actor === "pilot" &&
    bookingStatus === "in_progress" &&
    (delivery?.status === "draft" ||
      delivery?.status === "rejected" ||
      !delivery);

  const canClientReview =
    actor === "client" &&
    bookingStatus === "in_progress" &&
    delivery?.status === "submitted";

  const { deliverables, revisionRefs } = splitItems(delivery?.items ?? []);

  const sectionTitle =
    bookingStatus === "completed" || delivery?.status === "approved"
      ? "Deliverables"
      : delivery?.status === "rejected"
        ? actor === "pilot"
          ? "Revise and resubmit"
          : "Revision requested"
        : delivery?.status === "submitted"
          ? actor === "pilot"
            ? "Submission under review"
            : "Review deliverables"
          : actor === "pilot"
            ? "Deliver work"
            : "Deliverables";

  const sectionHelp =
    bookingStatus === "completed" || delivery?.status === "approved"
      ? "This contract is complete. Final deliverables are listed below."
      : actor === "pilot"
        ? delivery?.status === "rejected"
          ? "The client requested changes. Review their brief and references, update your package, then resubmit."
          : delivery?.status === "submitted"
            ? "Your package is with the client. You can resubmit only if they request revisions."
            : "Upload files, complete the delivery package details, then submit for client approval."
        : delivery?.status === "submitted"
          ? "Approve the work to complete the contract, or send a clear revision brief with optional reference files."
          : delivery?.status === "rejected"
            ? "Waiting for the pilot to resubmit after your revision notes."
            : "Review submitted deliverables and approve to complete the contract.";

  if (
    bookingStatus === "pending" ||
    bookingStatus === "confirmed" ||
    bookingStatus === "cancelled"
  ) {
    return null;
  }

  async function refreshDelivery() {
    const res = await fetch(`${apiBase}/${bookingId}/delivery`);
    const data = await res.json();
    setDelivery(data.delivery ?? null);
    setPackageDraft(
      deliveryPackageDraftFromNotes(data.delivery?.notes ?? null),
    );
    router.refresh();
  }

  async function handleAddLink(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    if (!linkUrl.trim()) {
      setFieldErrors({ linkUrl: "Enter a valid link before adding." });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/${bookingId}/delivery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: linkUrl, label: linkLabel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFieldErrors({
          linkUrl: data.error ?? "Failed to add link.",
        });
        return;
      }
      setDelivery(data.delivery);
      setLinkUrl("");
      setLinkLabel("");
      router.refresh();
    } catch {
      setFieldErrors({ linkUrl: "Failed to add link." });
    } finally {
      setBusy(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFieldErrors({});
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${apiBase}/${bookingId}/delivery`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setFieldErrors({ file: data.error ?? "Failed to upload file." });
        return;
      }
      setDelivery(data.delivery);
      router.refresh();
    } catch {
      setFieldErrors({ file: "Failed to upload file." });
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  async function savePackageNotes(
    draft: DeliveryPackageDraft,
  ): Promise<BookingDeliveryDto | null> {
    const validated = validateDeliveryPackage(draft);
    if (!validated.ok) {
      setFieldErrors({ [validated.field]: validated.error });
      return null;
    }
    const res = await fetch(`${apiBase}/${bookingId}/delivery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: validated.notes }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFieldErrors({
        summary: data.error ?? "Failed to save package details.",
      });
      return null;
    }
    setDelivery(data.delivery);
    setPackageDraft(deliveryPackageDraftFromNotes(data.delivery?.notes));
    return data.delivery as BookingDeliveryDto;
  }

  async function handleSavePackage() {
    setFieldErrors({});
    setBusy(true);
    try {
      await savePackageNotes(packageDraft);
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveItem(itemId: string) {
    if (actor !== "pilot") return;
    setFieldErrors({});
    setBusy(true);
    try {
      const res = await fetch(
        `/api/pilot/bookings/${bookingId}/delivery/files/${itemId}`,
        { method: "DELETE" },
      );
      const data = await res.json();
      if (!res.ok) {
        setFieldErrors({
          form: data.error ?? "Failed to remove deliverable.",
        });
        return;
      }
      setDelivery(data.delivery);
      router.refresh();
    } catch {
      setFieldErrors({ form: "Failed to remove deliverable." });
    } finally {
      setBusy(false);
    }
  }

  async function ensurePendingLinkAdded(): Promise<BookingDeliveryDto | null> {
    const url = linkUrl.trim();
    if (!url) return delivery;
    const res = await fetch(`${apiBase}/${bookingId}/delivery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, label: linkLabel.trim() || undefined }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error ?? "Failed to add link before submit.");
    }
    setLinkUrl("");
    setLinkLabel("");
    setDelivery(data.delivery);
    return data.delivery as BookingDeliveryDto;
  }

  async function handleSubmitForReview() {
    setFieldErrors({});
    setBusy(true);
    try {
      const saved = await savePackageNotes(packageDraft);
      if (!saved) return;

      const current = await ensurePendingLinkAdded();
      const itemCount = splitItems(
        current?.items ?? delivery?.items ?? [],
      ).deliverables.length;
      if (itemCount === 0) {
        setFieldErrors({
          deliverables:
            "Add at least one file or link, then submit for client review.",
        });
        return;
      }

      const res = await fetch(`${apiBase}/${bookingId}/delivery/submit`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        const message = data.error ?? "Failed to submit deliverables.";
        if (/summary/i.test(message)) {
          setFieldErrors({ summary: message });
        } else if (/coverage|asset/i.test(message)) {
          setFieldErrors({ coverage: message });
        } else if (/equipment|aircraft|camera/i.test(message)) {
          setFieldErrors({ equipment: message });
        } else if (/file or link/i.test(message)) {
          setFieldErrors({ deliverables: message });
        } else {
          setFieldErrors({ form: message });
        }
        return;
      }
      setDelivery(data.delivery);
      router.refresh();
    } catch (err) {
      setFieldErrors({
        form:
          err instanceof Error ? err.message : "Failed to submit deliverables.",
      });
    } finally {
      setBusy(false);
    }
  }

  function toggleRevisionReason(id: RevisionReasonId) {
    setRevisionDraft((prev) => {
      const selected = prev.reasons.includes(id);
      return {
        ...prev,
        reasons: selected
          ? prev.reasons.filter((reason) => reason !== id)
          : [...prev.reasons, id],
      };
    });
    setFieldErrors((prev) => ({ ...prev, reasons: undefined }));
  }

  async function handleReview(decision: "approve" | "reject") {
    setFieldErrors({});
    let feedback: string | undefined;
    if (decision === "reject") {
      setRevisionMode(true);
      const validated = validateRevisionRequest(revisionDraft);
      if (!validated.ok) {
        setFieldErrors({ [validated.field]: validated.error });
        return;
      }
      if (revisionFiles.length > DELIVERY_MAX_REVISION_REFS) {
        setFieldErrors({
          revisionFiles: `Attach up to ${DELIVERY_MAX_REVISION_REFS} reference files.`,
        });
        return;
      }
      feedback = validated.feedback;
    }
    setBusy(true);
    try {
      let res: Response;
      if (decision === "reject" && revisionFiles.length > 0) {
        const formData = new FormData();
        formData.append("decision", "reject");
        formData.append("feedback", feedback ?? "");
        for (const file of revisionFiles) {
          formData.append("files", file);
        }
        res = await fetch(`${apiBase}/${bookingId}/delivery/review`, {
          method: "POST",
          body: formData,
        });
      } else {
        res = await fetch(`${apiBase}/${bookingId}/delivery/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision, feedback }),
        });
      }
      const data = await res.json();
      if (!res.ok) {
        if (decision === "reject") {
          setFieldErrors({
            changes: data.error ?? "Failed to request revisions.",
          });
        } else {
          setFieldErrors({
            form: data.error ?? "Failed to approve deliverables.",
          });
        }
        return;
      }
      setDelivery(data.delivery);
      setRevisionDraft(EMPTY_REVISION);
      setRevisionFiles([]);
      setRevisionMode(false);
      await refreshDelivery();
    } catch {
      setFieldErrors({
        form:
          decision === "reject"
            ? "Failed to request revisions."
            : "Failed to approve deliverables.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ras-panel" id="deliver">
      <h3 className="ras-panel-title">{sectionTitle}</h3>
      <p className="ras-help">{sectionHelp}</p>

      {loading ? (
        <p className="mt-4 ras-help">Loading deliverables…</p>
      ) : null}

      {delivery ? (
        <p className="booking-delivery-status">{statusLabel(delivery.status)}</p>
      ) : null}

      {delivery?.clientFeedback && actor === "pilot" ? (
        <RevisionFeedbackCard
          title="Client revision brief"
          feedback={delivery.clientFeedback}
        />
      ) : null}

      {delivery?.clientFeedback &&
      actor === "client" &&
      delivery.status === "rejected" ? (
        <RevisionFeedbackCard
          title="Your revision request"
          feedback={delivery.clientFeedback}
        />
      ) : null}

      {revisionRefs.length > 0 ? (
        <div className="mt-4">
          <p className="booking-delivery-revision-label">
            Revision reference files
          </p>
          <ul className="mt-2 space-y-2">
            {revisionRefs.map((item) => (
              <DeliveryItemRow
                key={item.id}
                item={item}
                href={`${apiBase}/${bookingId}/delivery/files/${item.id}`}
              />
            ))}
          </ul>
        </div>
      ) : null}

      {deliverables.length ? (
        <ul className="mt-4 space-y-2">
          {deliverables.map((item) => (
            <DeliveryItemRow
              key={item.id}
              item={item}
              href={
                item.kind === "link" && item.url
                  ? item.url
                  : `${apiBase}/${bookingId}/delivery/files/${item.id}`
              }
              external={item.kind === "link"}
              onRemove={
                canPilotEdit
                  ? () => void handleRemoveItem(item.id)
                  : undefined
              }
              busy={busy}
            />
          ))}
        </ul>
      ) : (
        <p className="mt-4 ras-help">No deliverables yet.</p>
      )}

      {delivery?.notes ? (
        <DeliveryPackageCard notes={delivery.notes} />
      ) : null}

      {canPilotEdit ? (
        <div className="booking-delivery-compose">
          <div>
            <label className="block text-sm font-medium" htmlFor="delivery-file">
              Upload file
            </label>
            <input
              id="delivery-file"
              type="file"
              className={`mt-2 block w-full text-sm${fieldErrors.file ? " ras-input--invalid" : ""}`}
              disabled={busy}
              accept=".pdf,.jpg,.jpeg,.png,.webp,.mp4,.zip"
              aria-invalid={fieldErrors.file ? true : undefined}
              onChange={(e) => void handleFileChange(e)}
            />
            <FieldError>{fieldErrors.file}</FieldError>
          </div>

          <form onSubmit={handleAddLink} className="booking-delivery-link-form">
            <label className="block text-sm font-medium" htmlFor="delivery-link">
              Add link
            </label>
            <input
              id="delivery-link"
              type="url"
              placeholder="https://"
              value={linkUrl}
              disabled={busy}
              aria-invalid={fieldErrors.linkUrl ? true : undefined}
              className={`w-full rounded-md border border-border bg-background px-3 py-2 text-sm${fieldErrors.linkUrl ? " ras-input--invalid" : ""}`}
              onChange={(e) => {
                setLinkUrl(e.target.value);
                if (fieldErrors.linkUrl) {
                  setFieldErrors((prev) => ({ ...prev, linkUrl: undefined }));
                }
              }}
            />
            <FieldError>{fieldErrors.linkUrl}</FieldError>
            <input
              type="text"
              placeholder="Label (optional)"
              value={linkLabel}
              disabled={busy}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              onChange={(e) => setLinkLabel(e.target.value)}
            />
            <button
              type="submit"
              className="ras-btn-primary"
              disabled={busy || !linkUrl.trim()}
            >
              Add link
            </button>
          </form>

          <div className="booking-delivery-package-fields">
            <p className="booking-delivery-revision-label">Delivery package</p>
            <div>
              <label
                className="block text-sm font-medium"
                htmlFor="delivery-summary"
              >
                Package summary <span className="text-gold">*</span>
              </label>
              <textarea
                id="delivery-summary"
                rows={2}
                placeholder="What this submission includes and why it meets the brief."
                value={packageDraft.summary}
                disabled={busy}
                aria-invalid={fieldErrors.summary ? true : undefined}
                className={`mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-sm${fieldErrors.summary ? " ras-input--invalid" : ""}`}
                onChange={(e) => {
                  setPackageDraft((prev) => ({
                    ...prev,
                    summary: e.target.value,
                  }));
                  if (fieldErrors.summary) {
                    setFieldErrors((prev) => ({ ...prev, summary: undefined }));
                  }
                }}
              />
              <FieldError>{fieldErrors.summary}</FieldError>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium"
                  htmlFor="delivery-flight-date"
                >
                  Flight / capture date
                </label>
                <input
                  id="delivery-flight-date"
                  type="date"
                  value={packageDraft.flightDate}
                  disabled={busy}
                  className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  onChange={(e) =>
                    setPackageDraft((prev) => ({
                      ...prev,
                      flightDate: e.target.value,
                    }))
                  }
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium"
                  htmlFor="delivery-equipment"
                >
                  Equipment used <span className="text-gold">*</span>
                </label>
                <input
                  id="delivery-equipment"
                  type="text"
                  placeholder="Aircraft, camera, lenses"
                  value={packageDraft.equipment}
                  disabled={busy}
                  aria-invalid={fieldErrors.equipment ? true : undefined}
                  className={`mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-sm${fieldErrors.equipment ? " ras-input--invalid" : ""}`}
                  onChange={(e) => {
                    setPackageDraft((prev) => ({
                      ...prev,
                      equipment: e.target.value,
                    }));
                    if (fieldErrors.equipment) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        equipment: undefined,
                      }));
                    }
                  }}
                />
                <FieldError>{fieldErrors.equipment}</FieldError>
              </div>
            </div>

            <div>
              <label
                className="block text-sm font-medium"
                htmlFor="delivery-coverage"
              >
                Coverage & assets <span className="text-gold">*</span>
              </label>
              <textarea
                id="delivery-coverage"
                rows={3}
                placeholder="Angles covered, still count, clip lengths, formats, naming."
                value={packageDraft.coverage}
                disabled={busy}
                aria-invalid={fieldErrors.coverage ? true : undefined}
                className={`mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-sm${fieldErrors.coverage ? " ras-input--invalid" : ""}`}
                onChange={(e) => {
                  setPackageDraft((prev) => ({
                    ...prev,
                    coverage: e.target.value,
                  }));
                  if (fieldErrors.coverage) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      coverage: undefined,
                    }));
                  }
                }}
              />
              <FieldError>{fieldErrors.coverage}</FieldError>
            </div>

            <div>
              <label
                className="block text-sm font-medium"
                htmlFor="delivery-client-notes"
              >
                Additional notes for client
              </label>
              <textarea
                id="delivery-client-notes"
                rows={2}
                placeholder="Access notes, raw files available, follow-up suggestions…"
                value={packageDraft.clientNotes}
                disabled={busy}
                className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                onChange={(e) =>
                  setPackageDraft((prev) => ({
                    ...prev,
                    clientNotes: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          <div className="booking-delivery-actions">
            <button
              type="button"
              className="ras-btn-outline"
              disabled={busy}
              onClick={() => void handleSavePackage()}
            >
              Save package details
            </button>
            <button
              type="button"
              className="ras-btn-primary booking-delivery-submit"
              disabled={busy}
              onClick={() => void handleSubmitForReview()}
            >
              {busy
                ? "Submitting…"
                : delivery?.status === "rejected"
                  ? "Submit revisions"
                  : "Submit for Client Review"}
            </button>
          </div>
          <FieldError>{fieldErrors.deliverables}</FieldError>
          <FieldError>{fieldErrors.form}</FieldError>
          {!deliverables.length && !linkUrl.trim() ? (
            <p className="ras-help booking-delivery-hint">
              Add a file or link and complete package details before submitting.
            </p>
          ) : null}
        </div>
      ) : null}

      {canClientReview ? (
        <div className="booking-delivery-review">
          <h4 className="booking-delivery-review-title">Client decision</h4>
          <p className="booking-delivery-review-copy">
            Approve closes the mission and releases the next payment step. A
            revision request gives the pilot a clear brief: why, what to change,
            what “accepted” looks like, and optional reference documents or
            images.
          </p>

          {!revisionMode ? (
            <div className="booking-delivery-review-actions">
              <button
                type="button"
                className="ras-btn-primary"
                disabled={busy}
                onClick={() => void handleReview("approve")}
              >
                Approve deliverables
              </button>
              <button
                type="button"
                className="ras-btn-outline"
                disabled={busy}
                onClick={() => {
                  setRevisionMode(true);
                  setFieldErrors({});
                }}
              >
                Request revisions
              </button>
              <FieldError>{fieldErrors.form}</FieldError>
            </div>
          ) : (
            <div className="booking-delivery-revision-panel">
              <div>
                <p className="booking-delivery-revision-label">
                  Why are you requesting revisions?{" "}
                  <span className="text-gold">*</span>
                </p>
                <div
                  className="booking-delivery-reason-grid"
                  role="group"
                  aria-label="Revision reasons"
                >
                  {REVISION_REASON_OPTIONS.map((option) => {
                    const active = revisionDraft.reasons.includes(option.id);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        disabled={busy}
                        aria-pressed={active}
                        className={`booking-delivery-reason${active ? " booking-delivery-reason--active" : ""}`}
                        onClick={() => toggleRevisionReason(option.id)}
                      >
                        <span className="booking-delivery-reason-title">
                          {option.label}
                        </span>
                        <span className="booking-delivery-reason-hint">
                          {option.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <FieldError>{fieldErrors.reasons}</FieldError>
              </div>

              <fieldset className="booking-delivery-priority">
                <legend className="booking-delivery-revision-label">
                  Priority
                </legend>
                <div className="booking-delivery-priority-options">
                  {REVISION_PRIORITY_OPTIONS.map((option) => {
                    const active = revisionDraft.priority === option.id;
                    return (
                      <label
                        key={option.id}
                        className={`booking-delivery-priority-option${active ? " booking-delivery-priority-option--active" : ""}`}
                      >
                        <input
                          type="radio"
                          name="revision-priority"
                          value={option.id}
                          checked={active}
                          disabled={busy}
                          onChange={() =>
                            setRevisionDraft((prev) => ({
                              ...prev,
                              priority: option.id as RevisionPriorityId,
                            }))
                          }
                        />
                        <span>
                          <strong>{option.label}</strong>
                          <span className="booking-delivery-reason-hint">
                            {option.hint}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label
                  className="booking-delivery-revision-label"
                  htmlFor="delivery-revision-changes"
                >
                  What must change <span className="text-gold">*</span>
                </label>
                <textarea
                  id="delivery-revision-changes"
                  rows={4}
                  placeholder="Be specific: which files/angles, what is wrong, and what the replacement should look like."
                  value={revisionDraft.changes}
                  disabled={busy}
                  aria-invalid={fieldErrors.changes ? true : undefined}
                  className={`w-full rounded-md border border-border bg-background px-3 py-2 text-sm${fieldErrors.changes ? " ras-input--invalid" : ""}`}
                  onChange={(e) => {
                    setRevisionDraft((prev) => ({
                      ...prev,
                      changes: e.target.value,
                    }));
                    if (fieldErrors.changes) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        changes: undefined,
                      }));
                    }
                  }}
                />
                <FieldError>{fieldErrors.changes}</FieldError>
              </div>

              <div>
                <label
                  className="booking-delivery-revision-label"
                  htmlFor="delivery-revision-acceptance"
                >
                  Accepted when <span className="text-gold">*</span>
                </label>
                <textarea
                  id="delivery-revision-acceptance"
                  rows={3}
                  placeholder="Example: All stills are sharp in daylight, site perimeter is fully covered, and the overview clip is 10–15 seconds."
                  value={revisionDraft.acceptance}
                  disabled={busy}
                  aria-invalid={fieldErrors.acceptance ? true : undefined}
                  className={`w-full rounded-md border border-border bg-background px-3 py-2 text-sm${fieldErrors.acceptance ? " ras-input--invalid" : ""}`}
                  onChange={(e) => {
                    setRevisionDraft((prev) => ({
                      ...prev,
                      acceptance: e.target.value,
                    }));
                    if (fieldErrors.acceptance) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        acceptance: undefined,
                      }));
                    }
                  }}
                />
                <FieldError>{fieldErrors.acceptance}</FieldError>
              </div>

              <div>
                <label
                  className="booking-delivery-revision-label"
                  htmlFor="delivery-revision-files"
                >
                  Reference documents or images
                </label>
                <input
                  id="delivery-revision-files"
                  type="file"
                  multiple
                  disabled={busy}
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.mp4,.zip"
                  aria-invalid={fieldErrors.revisionFiles ? true : undefined}
                  className={`mt-2 block w-full text-sm${fieldErrors.revisionFiles ? " ras-input--invalid" : ""}`}
                  onChange={(e) => {
                    const next = Array.from(e.target.files ?? []).slice(
                      0,
                      DELIVERY_MAX_REVISION_REFS,
                    );
                    setRevisionFiles(next);
                    if (fieldErrors.revisionFiles) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        revisionFiles: undefined,
                      }));
                    }
                  }}
                />
                <p className="ras-help">
                  Optional. Attach marked-up stills, a PDF brief, or example
                  frames (up to {DELIVERY_MAX_REVISION_REFS}).
                </p>
                {revisionFiles.length > 0 ? (
                  <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                    {revisionFiles.map((file) => (
                      <li key={`${file.name}-${file.size}`}>{file.name}</li>
                    ))}
                  </ul>
                ) : null}
                <FieldError>{fieldErrors.revisionFiles}</FieldError>
              </div>

              <div className="booking-delivery-revision-actions">
                <button
                  type="button"
                  className="ras-btn-primary"
                  disabled={busy}
                  onClick={() => void handleReview("reject")}
                >
                  {busy ? "Sending…" : "Send revision brief"}
                </button>
                <button
                  type="button"
                  className="ras-btn-outline"
                  disabled={busy}
                  onClick={() => {
                    setRevisionMode(false);
                    setRevisionFiles([]);
                    setFieldErrors({});
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {bookingStatus === "completed" && delivery?.status === "approved" ? (
        <p className="mt-4 text-sm text-green-600" role="status">
          Deliverables approved and contract completed.
        </p>
      ) : null}
    </div>
  );
}

function DeliveryItemRow({
  item,
  href,
  external,
  onRemove,
  busy,
}: {
  item: DeliveryItem;
  href: string;
  external?: boolean;
  onRemove?: () => void;
  busy?: boolean;
}) {
  return (
    <li className="ras-list-row">
      <span>{item.label}</span>
      <span className="inline-flex flex-wrap items-center gap-3">
        {item.kind === "link" || item.storedFileName ? (
          <a
            href={href}
            target={external ? "_blank" : undefined}
            rel={external ? "noreferrer" : undefined}
            className="ras-link"
          >
            {external ? "Open link →" : "Download →"}
          </a>
        ) : null}
        {onRemove ? (
          <button
            type="button"
            className="ras-link"
            disabled={busy}
            onClick={onRemove}
          >
            Remove
          </button>
        ) : null}
      </span>
    </li>
  );
}

function DeliveryPackageCard({ notes }: { notes: string }) {
  const parsed = parseDeliveryPackageNotes(notes);
  if (!parsed.structured) {
    if (!parsed.raw) return null;
    return (
      <p className="mt-4 whitespace-pre-wrap ras-help">
        Pilot notes: {parsed.raw}
      </p>
    );
  }

  return (
    <div className="booking-delivery-brief mt-3" role="status">
      <p className="booking-delivery-brief-title">Delivery package</p>
      <dl className="booking-delivery-brief-grid">
        {parsed.summary ? (
          <div className="booking-delivery-brief-wide">
            <dt>Summary</dt>
            <dd className="whitespace-pre-wrap">{parsed.summary}</dd>
          </div>
        ) : null}
        {parsed.flightDate ? (
          <div>
            <dt>Flight / capture</dt>
            <dd>{parsed.flightDate}</dd>
          </div>
        ) : null}
        {parsed.equipment ? (
          <div>
            <dt>Equipment</dt>
            <dd>{parsed.equipment}</dd>
          </div>
        ) : null}
        {parsed.coverage ? (
          <div className="booking-delivery-brief-wide">
            <dt>Coverage & assets</dt>
            <dd className="whitespace-pre-wrap">{parsed.coverage}</dd>
          </div>
        ) : null}
        {parsed.clientNotes ? (
          <div className="booking-delivery-brief-wide">
            <dt>Notes for client</dt>
            <dd className="whitespace-pre-wrap">{parsed.clientNotes}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}

function RevisionFeedbackCard({
  title,
  feedback,
}: {
  title: string;
  feedback: string;
}) {
  const parsed = parseRevisionFeedback(feedback);
  if (!parsed.structured) {
    return (
      <div className="ras-alert ras-alert--warn mt-3" role="status">
        <strong>{title}</strong>
        <p className="mt-1 whitespace-pre-wrap">{parsed.raw}</p>
      </div>
    );
  }

  return (
    <div className="booking-delivery-brief mt-3" role="status">
      <p className="booking-delivery-brief-title">{title}</p>
      <dl className="booking-delivery-brief-grid">
        {parsed.priority ? (
          <div>
            <dt>Priority</dt>
            <dd>{parsed.priority}</dd>
          </div>
        ) : null}
        {parsed.reasons ? (
          <div>
            <dt>Reasons</dt>
            <dd>{parsed.reasons}</dd>
          </div>
        ) : null}
        {parsed.changes ? (
          <div className="booking-delivery-brief-wide">
            <dt>What to change</dt>
            <dd className="whitespace-pre-wrap">{parsed.changes}</dd>
          </div>
        ) : null}
        {parsed.acceptance ? (
          <div className="booking-delivery-brief-wide">
            <dt>Accepted when</dt>
            <dd className="whitespace-pre-wrap">{parsed.acceptance}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
