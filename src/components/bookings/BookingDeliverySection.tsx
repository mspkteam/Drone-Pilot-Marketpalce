"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FieldError } from "@/components/ui/FieldError";
import type { BookingActor } from "@/lib/bookings/status";
import type { BookingDeliveryDto, DeliveryStatus } from "@/types/delivery";
import type { BookingStatus } from "@/types/booking";

type BookingDeliverySectionProps = {
  bookingId: string;
  bookingStatus: BookingStatus;
  actor: BookingActor;
};

type FieldErrors = {
  linkUrl?: string;
  feedback?: string;
  deliverables?: string;
  file?: string;
  notes?: string;
  form?: string;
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
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState("");
  const [revisionMode, setRevisionMode] = useState(false);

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
        if (data.delivery?.notes) setNotes(data.delivery.notes);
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
          ? "The client requested changes. Update your files or links, then resubmit."
          : delivery?.status === "submitted"
            ? "Your package is with the client. You can resubmit only if they request revisions."
            : "Upload files or share links, then submit for client approval."
        : delivery?.status === "submitted"
          ? "Approve the work to complete the contract, or request clear revisions the pilot can act on."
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

  async function handleSaveNotes() {
    setFieldErrors({});
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/${bookingId}/delivery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFieldErrors({ notes: data.error ?? "Failed to save notes." });
        return;
      }
      setDelivery(data.delivery);
    } catch {
      setFieldErrors({ notes: "Failed to save notes." });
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
      if (notes.trim()) {
        const notesRes = await fetch(`${apiBase}/${bookingId}/delivery`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes }),
        });
        const notesData = await notesRes.json();
        if (!notesRes.ok) {
          setFieldErrors({
            notes: notesData.error ?? "Failed to save notes before submit.",
          });
          return;
        }
        setDelivery(notesData.delivery);
      }

      const current = await ensurePendingLinkAdded();
      const itemCount = current?.items.length ?? delivery?.items.length ?? 0;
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
        setFieldErrors({
          form: data.error ?? "Failed to submit deliverables.",
        });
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

  async function handleReview(decision: "approve" | "reject") {
    setFieldErrors({});
    if (decision === "reject" && !feedback.trim()) {
      setRevisionMode(true);
      setFieldErrors({
        feedback: "Tell the pilot what to change before requesting revisions.",
      });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/${bookingId}/delivery/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, feedback }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (decision === "reject") {
          setFieldErrors({
            feedback: data.error ?? "Failed to request revisions.",
          });
        } else {
          setFieldErrors({ form: data.error ?? "Failed to approve deliverables." });
        }
        return;
      }
      setDelivery(data.delivery);
      setFeedback("");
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

      {fieldErrors.form ? <FieldError>{fieldErrors.form}</FieldError> : null}

      {delivery ? (
        <p className="booking-delivery-status">{statusLabel(delivery.status)}</p>
      ) : null}

      {delivery?.clientFeedback && actor === "pilot" ? (
        <div className="ras-alert ras-alert--warn mt-3" role="status">
          <strong>Client revision notes</strong>
          <p className="mt-1 whitespace-pre-wrap">{delivery.clientFeedback}</p>
        </div>
      ) : null}

      {delivery?.clientFeedback &&
      actor === "client" &&
      delivery.status === "rejected" ? (
        <div className="ras-alert ras-alert--warn mt-3" role="status">
          <strong>Your revision request</strong>
          <p className="mt-1 whitespace-pre-wrap">{delivery.clientFeedback}</p>
        </div>
      ) : null}

      {delivery?.items.length ? (
        <ul className="mt-4 space-y-2">
          {delivery.items.map((item) => (
            <li key={item.id} className="ras-list-row">
              <span>{item.label}</span>
              <span className="inline-flex flex-wrap items-center gap-3">
                {item.kind === "link" && item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="ras-link"
                  >
                    Open link →
                  </a>
                ) : item.storedFileName ? (
                  <a
                    href={`${apiBase}/${bookingId}/delivery/files/${item.id}`}
                    className="ras-link"
                  >
                    Download →
                  </a>
                ) : null}
                {canPilotEdit ? (
                  <button
                    type="button"
                    className="ras-link"
                    disabled={busy}
                    onClick={() => void handleRemoveItem(item.id)}
                  >
                    Remove
                  </button>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 ras-help">No deliverables yet.</p>
      )}

      {delivery?.notes ? (
        <p className="mt-4 whitespace-pre-wrap ras-help">
          Pilot notes: {delivery.notes}
        </p>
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

          <div>
            <label className="block text-sm font-medium" htmlFor="delivery-notes">
              Notes for client
            </label>
            <textarea
              id="delivery-notes"
              rows={3}
              value={notes}
              disabled={busy}
              aria-invalid={fieldErrors.notes ? true : undefined}
              className={`mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-sm${fieldErrors.notes ? " ras-input--invalid" : ""}`}
              onChange={(e) => setNotes(e.target.value)}
            />
            <FieldError>{fieldErrors.notes}</FieldError>
          </div>

          <div className="booking-delivery-actions">
            <button
              type="button"
              className="ras-btn-outline"
              disabled={busy}
              onClick={() => void handleSaveNotes()}
            >
              Save notes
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
          {!delivery?.items.length && !linkUrl.trim() ? (
            <p className="ras-help booking-delivery-hint">
              Add a file or link before submitting for client review.
            </p>
          ) : null}
        </div>
      ) : null}

      {canClientReview ? (
        <div className="booking-delivery-review">
          <h4 className="booking-delivery-review-title">Client decision</h4>
          <p className="booking-delivery-review-copy">
            Approve if the package meets the brief. To ask for changes, open
            revision request and describe exactly what should be updated.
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
            </div>
          ) : (
            <div className="booking-delivery-revision-panel">
              <label
                className="block text-sm font-medium"
                htmlFor="delivery-revision-notes"
              >
                Revision notes <span className="text-gold">*</span>
              </label>
              <textarea
                id="delivery-revision-notes"
                rows={4}
                placeholder="Example: Replace stills 3–5 with clearer midday shots and include a 10-second overview clip."
                value={feedback}
                disabled={busy}
                aria-invalid={fieldErrors.feedback ? true : undefined}
                className={`w-full rounded-md border border-border bg-background px-3 py-2 text-sm${fieldErrors.feedback ? " ras-input--invalid" : ""}`}
                onChange={(e) => {
                  setFeedback(e.target.value);
                  if (fieldErrors.feedback) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      feedback: undefined,
                    }));
                  }
                }}
              />
              <FieldError>{fieldErrors.feedback}</FieldError>
              <p className="ras-help">
                Clear notes help the pilot fix the right issues on the first
                resubmit.
              </p>
              <div className="booking-delivery-revision-actions">
                <button
                  type="button"
                  className="ras-btn-primary"
                  disabled={busy}
                  onClick={() => void handleReview("reject")}
                >
                  {busy ? "Sending…" : "Send revision request"}
                </button>
                <button
                  type="button"
                  className="ras-btn-outline"
                  disabled={busy}
                  onClick={() => {
                    setRevisionMode(false);
                    setFieldErrors((prev) => ({
                      ...prev,
                      feedback: undefined,
                    }));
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
