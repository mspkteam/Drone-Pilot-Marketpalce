import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { userHasAcceptedCurrentTerms } from "@/lib/compliance/chargeback-evidence";

export async function redirectIfTermsAcceptanceRequired(
  userId: string | undefined,
  role: string | undefined,
) {
  if (!userId || (role !== "pilot" && role !== "client")) return;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { termsAcceptedAt: true, termsVersion: true },
  });
  if (!user || userHasAcceptedCurrentTerms(user)) return;
  redirect("/accept-terms");
}
