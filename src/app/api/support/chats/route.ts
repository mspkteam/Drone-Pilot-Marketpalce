import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getSupportRequesterDisplayForUser } from "@/lib/support/requester-display";
import {
  assembleSupportUploadRefs,
  parseSupportCreateForm,
} from "@/lib/support/parse";
import {
  createSupportChat,
  listSupportChatsForRequester,
  mapUserRoleToRequesterRole,
} from "@/lib/support/support";
import type { UserRole } from "@/types/roles";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ chats: [] });
  }

  if (session.user.role === "moderator") {
    return NextResponse.json(
      { error: "Moderators cannot use support chat." },
      { status: 403 },
    );
  }

  const chats = await listSupportChatsForRequester(session.user.id);
  return NextResponse.json({ chats });
}

export async function POST(request: Request) {
  const session = await auth();
  const requesterRole = mapUserRoleToRequesterRole(session?.user?.role);

  let requesterName = "";
  let requesterEmail = "";
  let message = "";
  let attachments: Awaited<
    ReturnType<typeof parseSupportCreateForm>
  >["attachments"] = [];

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const parsed = await parseSupportCreateForm(formData);
    if (parsed.attachmentError) {
      return NextResponse.json(
        { error: parsed.attachmentError },
        { status: 400 },
      );
    }
    requesterName = parsed.requesterName;
    requesterEmail = parsed.requesterEmail;
    message = parsed.message;
    attachments = parsed.attachments;
  } else {
    const body = await request.json();
    requesterName = String(body.requesterName ?? "");
    requesterEmail = String(body.requesterEmail ?? "");
    message = String(body.message ?? "");
    const uploaded = await assembleSupportUploadRefs(body.uploads);
    if (!uploaded.ok) {
      return NextResponse.json({ error: uploaded.error }, { status: 400 });
    }
    attachments = uploaded.attachments;
  }

  if (session?.user) {
    if (session.user.role === "moderator") {
      return NextResponse.json(
        { error: "Moderators cannot start support chats." },
        { status: 403 },
      );
    }
    const display = await getSupportRequesterDisplayForUser(
      session.user.id,
      session.user.role as UserRole,
    );
    const trimmedName = requesterName.trim();
    requesterName = trimmedName.length >= 2 ? trimmedName : display.name;
    requesterEmail = requesterEmail.trim() || display.email;
  }

  const role = requesterRole ?? "guest";

  const result = await createSupportChat({
    requesterName,
    requesterEmail,
    message,
    requesterUserId: session?.user?.id ?? null,
    requesterRole: role,
    attachments,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json(
    {
      chat: result.chat,
      guestToken: result.guestToken,
    },
    { status: 201 },
  );
}
