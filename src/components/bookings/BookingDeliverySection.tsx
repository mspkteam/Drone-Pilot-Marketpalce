"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { BookingActor } from "@/lib/bookings/status";
import type { BookingDeliveryDto, DeliveryStatus } from "@/types/delivery";
import type { BookingStatus } from "@/types/booking";

type BookingDeliverySectionProps = {
  bookingId: string;
  bookingStatus: BookingStatus;
  actor: BookingActor;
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
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState("");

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
        setError(null);
      } catch {
        if (!cancelled) setError("Failed to load deliverables.");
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
          ? "Approve to complete the contract, or request revisions with clear feedback."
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
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/${bookingId}/delivery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: linkUrl, label: linkLabel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to add link.");
        return;
      }
      setDelivery(data.delivery);
      setLinkUrl("");
      setLinkLabel("");
      router.refresh();
    } catch {
      setError("Failed to add link.");
    } finally {
      setBusy(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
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
        setError(data.error ?? "Failed to upload file.");
        return;
      }
      setDelivery(data.delivery);
      router.refresh();
    } catch {
      setError("Failed to upload file.");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  async function handleSaveNotes() {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/${bookingId}/delivery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save notes.");
        return;
      }
      setDelivery(data.delivery);
    } catch {
      setError("Failed to save notes.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveItem(itemId: string) {
    if (actor !== "pilot") return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(
        `/api/pilot/bookings/${bookingId}/delivery/files/${itemId}`,
        { method: "DELETE" },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to remove deliverable.");
        return;
      }
      setDelivery(data.delivery);
      router.refresh();
    } catch {
      setError("Failed to remove deliverable.");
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
    setError(null);
    setBusy(true);
    try {
      // Flush notes so submit includes the latest copy.
      if (notes.trim()) {
        const notesRes = await fetch(`${apiBase}/${bookingId}/delivery`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes }),
        });
        const notesData = await notesRes.json();
        if (!notesRes.ok) {
          setError(notesData.error ?? "Failed to save notes before submit.");
          return;
        }
        setDelivery(notesData.delivery);
      }

      const current = await ensurePendingLinkAdded();
      const itemCount = current?.items.length ?? delivery?.items.length ?? 0;
      if (itemCount === 0) {
        setError("Add at least one file or link, then submit for client review.");
        return;
      }

      const res = await fetch(`${apiBase}/${bookingId}/delivery/submit`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to submit deliverables.");
        return;
      }
      setDelivery(data.delivery);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit deliverables.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleReview(decision: "approve" | "reject") {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/${bookingId}/delivery/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, feedback }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to review deliverables.");
        return;
      }
      setDelivery(data.delivery);
      setFeedback("");
      await refreshDelivery();
    } catch {
      setError("Failed to review deliverables.");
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

      {error ? (
        <p className="mt-4 ras-danger text-sm" role="alert">
          {error}
        </p>
      ) : null}

      {delivery ? (
        <p className="mt-4 text-sm">
          Status: <strong>{statusLabel(delivery.status)}</strong>
        </p>
      ) : null}

      {delivery?.clientFeedback && actor === "pilot" ? (
        <p className="ras-alert ras-alert--warn mt-3">
          Client feedback: {delivery.clientFeedback}
        </p>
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
            <label className="block text-sm font-medium">Upload file</label>
            <input
              type="file"
              className="mt-2 block w-full text-sm"
              disabled={busy}
              accept=".pdf,.jpg,.jpeg,.png,.webp,.mp4,.zip"
              onChange={(e) => void handleFileChange(e)}
            />
          </div>

          <form onSubmit={handleAddLink} className="booking-delivery-link-form">
            <label className="block text-sm font-medium">Add link</label>
            <input
              type="url"
              placeholder="https://"
              value={linkUrl}
              disabled={busy}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              onChange={(e) => setLinkUrl(e.target.value)}
            />
            <input
              type="text"
              placeholder="Label (optional)"
              value={linkLabel}
              disabled={busy}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              onChange={(e) => setLinkLabel(e.target.value)}
            />
            <Button type="submit" size="sm" disabled={busy || !linkUrl.trim()}>
              Add link
            </Button>
          </form>

          <div>
            <label className="block text-sm font-medium">Notes for client</label>
            <textarea
              rows={3}
              value={notes}
              disabled={busy}
              className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="booking-delivery-actions">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => void handleSaveNotes()}
            >
              Save notes
            </Button>
            <Button
              type="button"
              size="lg"
              variant="primary"
              className="booking-delivery-submit font-semibold tracking-wide"
              disabled={busy}
              onClick={() => void handleSubmitForReview()}
            >
              {busy ? "Submitting…" : "Submit for Client Review"}
            </Button>
          </div>
          {!delivery?.items.length && !linkUrl.trim() ? (
            <p className="ras-help booking-delivery-hint">
              Add a file or link before submitting for client review.
            </p>
          ) : null}
        </div>
      ) : null}

      {canClientReview ? (
        <div className="mt-6 space-y-3">
          <textarea
            rows={3}
            placeholder="Optional feedback or revision notes"
            value={feedback}
            disabled={busy}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            onChange={(e) => setFeedback(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={busy}
              onClick={() => void handleReview("approve")}
            >
              Approve deliverables
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void handleReview("reject")}
            >
              Request revisions
            </Button>
          </div>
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
