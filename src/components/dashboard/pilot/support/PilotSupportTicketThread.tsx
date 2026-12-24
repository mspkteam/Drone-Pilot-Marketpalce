"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SupportAttachmentUpload } from "@/components/support/SupportAttachmentUpload";
import { uploadSupportFiles } from "@/lib/support/upload-browser";
import { SupportMessageBubble } from "@/components/support/SupportMessageBubble";
import {
  formatSupportTicketId,
  SUPPORT_STATUS_BADGE,
  SUPPORT_STATUS_LABELS,
} from "@/components/support/support-chat-ui";
import { TypingIndicator } from "@/components/support/TypingIndicator";
import { inputClassName } from "@/components/ui/FormField";
import {
  SUPPORT_CLOSED_USER_MESSAGE,
  SUPPORT_RESOLVED_USER_MESSAGE,
} from "@/lib/support/constants";
import { cn } from "@/lib/utils";
import type { SupportChatThreadDto } from "@/types/support";

const POLL_MS = 2000;

type PilotSupportTicketThreadProps = {
  chatId: string;
  onBack: () => void;
};

export function PilotSupportTicketThread({
  chatId,
  onBack,
}: PilotSupportTicketThreadProps) {
  const [thread, setThread] = useState<SupportChatThreadDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [replyFiles, setReplyFiles] = useState<File[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const chatIdRef = useRef(chatId);
  chatIdRef.current = chatId;

  const loadThread = useCallback(async () => {
    const res = await fetch(`/api/support/chats/${chatId}`, { cache: "no-store" });
    const data = await res.json();
    if (chatIdRef.current !== chatId) return null;
    if (!res.ok || !data.chat) {
      setError(data.error ?? "Could not load this support ticket.");
      setThread(null);
      return null;
    }
    setError(null);
    setThread(data.chat as SupportChatThreadDto);
    return data.chat as SupportChatThreadDto;
  }, [chatId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setThread(null);
    setReply("");
    setReplyFiles([]);
    void loadThread().finally(() => {
      if (!cancelled) setLoading(false);
    });
    const interval = window.setInterval(() => {
      void loadThread();
    }, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [loadThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread?.messages.length, thread?.otherPartyTyping]);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    if (!reply.trim() && replyFiles.length === 0) return;
    setSending(true);
    setError(null);
    try {
      const uploaded = await uploadSupportFiles(replyFiles);
      if (!uploaded.ok) {
        setError(uploaded.error);
        return;
      }
      const res = await fetch(`/api/support/chats/${chatId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: reply,
          uploads: uploaded.uploads,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not send message.");
        return;
      }
      setReply("");
      setReplyFiles([]);
      await loadThread();
    } catch {
      setError("Could not send message.");
    } finally {
      setSending(false);
    }
  }

  const isClosed = thread?.status === "closed";
  const isResolved = thread?.status === "resolved";
  const canSend = !sending && (reply.trim().length > 0 || replyFiles.length > 0);

  return (
    <section className="pilot-support-thread" aria-label="Support ticket conversation">
      <div className="pilot-support-thread-header">
        <button type="button" className="pilot-support-thread-back" onClick={onBack}>
          Back to tickets
        </button>
        <div className="pilot-support-thread-heading">
          <div>
            <p className="pilot-support-thread-kicker">
              Ticket #{formatSupportTicketId(chatId)}
            </p>
            <h2 className="pilot-support-thread-title">
              {thread?.subject?.trim() || thread?.initialMessage || "Support conversation"}
            </h2>
          </div>
          {thread?.status ? (
            <span
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                SUPPORT_STATUS_BADGE[thread.status],
              )}
            >
              {SUPPORT_STATUS_LABELS[thread.status]}
            </span>
          ) : null}
        </div>
        <p className="pilot-support-thread-hours">
          Live support during posted hours. Replies can take up to 48 hours on
          weekdays.
        </p>
      </div>

      {error ? (
        <p className="pilot-support-thread-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="pilot-support-thread-messages">
        {loading && !thread ? (
          <p className="pilot-support-tickets-empty">Loading conversation…</p>
        ) : null}
        {thread?.messages.map((message) => (
          <SupportMessageBubble
            key={message.id}
            message={message}
            variant="user"
          />
        ))}
        {thread?.otherPartyTyping && !isClosed ? (
          <TypingIndicator label="Support" side="left" />
        ) : null}
        <div ref={bottomRef} />
      </div>

      {isResolved && !isClosed ? (
        <p className="pilot-support-thread-note">{SUPPORT_RESOLVED_USER_MESSAGE}</p>
      ) : null}

      {isClosed ? (
        <p className="pilot-support-thread-note">{SUPPORT_CLOSED_USER_MESSAGE}</p>
      ) : thread ? (
        <form onSubmit={sendReply} className="pilot-support-thread-composer">
          <textarea
            rows={3}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Type a message…"
            className={cn(inputClassName, "min-h-[72px] resize-none text-sm")}
          />
          <div className="pilot-support-thread-composer-actions">
            <SupportAttachmentUpload
              files={replyFiles}
              onFilesChange={setReplyFiles}
              disabled={sending}
              label="Attach"
              className="flex-1"
            />
            <button
              type="submit"
              disabled={!canSend}
              className="pilot-support-thread-send"
            >
              {sending ? "Sending…" : "Send"}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
