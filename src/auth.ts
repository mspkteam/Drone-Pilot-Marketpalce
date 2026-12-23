import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { validateLoginInput } from "@/lib/auth/validation";
import { reactivateUserIfEligible } from "@/lib/account/deactivation";
import {
  clearFailedLogins,
  getLoginLockoutMessage,
  recordFailedLogin,
} from "@/lib/auth/login-lockout";
import {
  userNeedsTotpChallenge,
  verifyUserTotpOrBackup,
} from "@/lib/auth/user-2fa";
import { isDeliverableEmailAddress } from "@/lib/notifications/email";
import type { UserRole } from "@/types/roles";

class EmailNotVerifiedError extends CredentialsSignin {
  code = "email_not_verified";
}

class AccountLockedError extends CredentialsSignin {
  code = "account_locked";
}

class TwoFactorRequiredError extends CredentialsSignin {
  code = "totp_required";
}

class TwoFactorInvalidError extends CredentialsSignin {
  code = "totp_invalid";
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        totp: { label: "Authenticator code", type: "text" },
      },
      async authorize(credentials) {
        try {
          const parsed = validateLoginInput({
            email: credentials?.email as string | undefined,
            password: credentials?.password as string | undefined,
          });

          if (!parsed.ok) return null;

          const lockMessage = await getLoginLockoutMessage(parsed.email);
          if (lockMessage) {
            throw new AccountLockedError();
          }

          const user = await prisma.user.findUnique({
            where: { email: parsed.email },
          });

          if (!user) {
            await recordFailedLogin(parsed.email);
            return null;
          }

          const valid = await verifyPassword(parsed.password, user.passwordHash);
          if (!valid) {
            await recordFailedLogin(parsed.email);
            return null;
          }

          if (!user.emailVerifiedAt) {
            // Seed/QA .local inboxes cannot receive mail — treat as verified.
            if (!isDeliverableEmailAddress(user.email)) {
              await prisma.user.update({
                where: { id: user.id },
                data: { emailVerifiedAt: new Date() },
              });
            } else {
              throw new EmailNotVerifiedError();
            }
          }

          if (user.status === "deactivated") {
            const restored = await reactivateUserIfEligible(user.id);
            if (!restored.ok) return null;
          } else if (user.status !== "active") {
            return null;
          }

          if (userNeedsTotpChallenge({ totpEnabledAt: user.totpEnabledAt })) {
            const totp = String(credentials?.totp ?? "").trim();
            if (!totp) {
              throw new TwoFactorRequiredError();
            }
            const check = await verifyUserTotpOrBackup(user.id, totp);
            if (!check.ok) {
              await recordFailedLogin(parsed.email);
              throw new TwoFactorInvalidError();
            }
          }

          await clearFailedLogins(parsed.email);

          const { recordLoginEvidence } = await import(
            "@/lib/compliance/chargeback-evidence"
          );
          const { getRequestIpFromHeaders } = await import(
            "@/lib/compliance/request-ip"
          );
          const loginIp = await getRequestIpFromHeaders();
          await recordLoginEvidence({
            userId: user.id,
            email: user.email,
            ipAddress: loginIp,
          });
          if (user.role === "pilot") {
            const activeMembership = await prisma.pilotProfile.findUnique({
              where: { userId: user.id },
              select: {
                id: true,
                subscriptions: {
                  where: { status: { in: ["active", "trialing"] } },
                  select: { id: true, status: true },
                  take: 1,
                },
              },
            });
            if (activeMembership?.subscriptions[0]) {
              const { recordChargebackEvidence } = await import(
                "@/lib/compliance/chargeback-evidence"
              );
              await recordChargebackEvidence({
                userId: user.id,
                email: user.email,
                eventType: "membership_activity",
                ipAddress: loginIp,
                metadata: {
                  subscriptionId: activeMembership.subscriptions[0].id,
                  status: activeMembership.subscriptions[0].status,
                  activity: "login",
                },
              });
            }
          }

          const pilotProfile = await prisma.pilotProfile.findUnique({
            where: { userId: user.id },
            select: { id: true },
          });

          return {
            id: user.id,
            email: user.email,
            role: user.role as UserRole,
            hasPilotProfile: Boolean(pilotProfile),
          };
        } catch (err) {
          if (err instanceof CredentialsSignin) throw err;
          console.error("[auth] credentials authorize failed:", err);
          return null;
        }
      },
    }),
  ],
});
