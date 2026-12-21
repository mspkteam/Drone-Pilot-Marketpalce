export const SUPPORT_OPEN_EVENT = "dm:support:open";
const PENDING_KEY = "dm_support_open_pending";

export type SupportOpenDetail = {
  action?: "open" | "new";
  chatId?: string;
};

function writePending(detail: SupportOpenDetail) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(detail));
  } catch {
    /* private mode / blocked storage */
  }
}

/** Opens the global SupportChatWidget without duplicating ticket UI. */
export function openSupportChatWidget(detail: SupportOpenDetail = { action: "open" }) {
  if (typeof window === "undefined") return;
  writePending(detail);
  window.dispatchEvent(
    new CustomEvent<SupportOpenDetail>(SUPPORT_OPEN_EVENT, { detail }),
  );
}

/** Replay a click that happened before the chat widget finished loading. */
export function consumePendingSupportOpen(): SupportOpenDetail | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING_KEY);
    const parsed = JSON.parse(raw) as SupportOpenDetail;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function supportChatIdFromLocation(
  search = typeof window === "undefined" ? "" : window.location.search,
): string | null {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const chatId = (params.get("chat") ?? params.get("supportChat") ?? "").trim();
  return chatId || null;
}
