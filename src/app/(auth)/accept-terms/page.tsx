import { redirect } from "next/navigation";
import { AcceptTermsForm } from "@/components/auth/AcceptTermsForm";
import { auth } from "@/auth";
import { userHasAcceptedCurrentTerms } from "@/lib/compliance/chargeback-evidence";
import { prisma } from "@/lib/db";
import { getDashboardHomeForRole } from "@/lib/auth/permissions";
import type { UserRole } from "@/types/roles";

export const metadata = { title: "Accept Terms" };

export default async function AcceptTermsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { termsAcceptedAt: true, termsVersion: true, role: true },
  });
  if (!user) {
    redirect("/login");
  }
  if (userHasAcceptedCurrentTerms(user)) {
    redirect(getDashboardHomeForRole(user.role as UserRole));
  }

  return <AcceptTermsForm />;
}
