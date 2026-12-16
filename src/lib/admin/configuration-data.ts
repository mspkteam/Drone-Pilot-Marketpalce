import { getCmsOverview, listCmsArticles } from "@/lib/cms/cms-store";
import {
  getDefaultPlatformConfig,
  getPersistedPlatformConfig,
  normalizeGradeRates,
  toDefaultCommissionRow,
} from "@/lib/admin/platform-settings";
import type { AdminConfigurationDataDto } from "@/types/admin-configuration";
import { isEmailDeliveryConfigured } from "@/lib/notifications/smtp-config";
import { describeStripeKeyMode } from "@/lib/stripe/key-mode";
import { isR2Configured } from "@/lib/storage/r2";

function envConfigured(key: string): boolean {
  const value = process.env[key]?.trim();
  return Boolean(value && value !== "[SENSITIVE]");
}

async function buildContentStats(): Promise<AdminConfigurationDataDto["contentStats"]> {
  const overview = await getCmsOverview();
  const articles = await listCmsArticles();
  const now = Date.now();
  const scheduled = articles.filter((article) => {
    if (!article.publishedAt) return false;
    return new Date(article.publishedAt).getTime() > now;
  }).length;

  const readTimes = articles
    .map((article) => article.readTimeMinutes)
    .filter((minutes) => minutes > 0);
  const avgMinutes =
    readTimes.length > 0
      ? readTimes.reduce((sum, minutes) => sum + minutes, 0) / readTimes.length
      : 3.2;
  const mins = Math.floor(avgMinutes);
  const secs = Math.round((avgMinutes - mins) * 60);

  return {
    publishedPages: overview.stats.publishedCount,
    drafts: overview.stats.draftCount,
    scheduled,
    avgReadTimeLabel: `${mins}m ${String(secs).padStart(2, "0")}s`,
    usingCmsPreview: overview.persistenceMode === "preview",
  };
}

export async function getAdminConfigurationData(): Promise<AdminConfigurationDataDto> {
  const persisted = await getPersistedPlatformConfig();
  const defaults = getDefaultPlatformConfig();

  return {
    defaultCommission: toDefaultCommissionRow(persisted.defaultCommissionRate),
    gradeRates: normalizeGradeRates(persisted.gradeRates),
    manageRules: persisted.manageRules,
    pilotOverridePreview: persisted.pilotOverridePreview,
    uniformShippingFlatRateUsd: persisted.uniformShippingFlatRateUsd,
    accountReactivationDays: persisted.accountReactivationDays,
    emailTemplates: [
      {
        id: "welcome-pilot",
        name: "Welcome — new pilots",
        subject: "Welcome to Remote Air Service",
        preheader: "Your pilot account is ready.",
        body: "Your pilot account is ready. Complete your profile to get started.",
        variables: ["{{role}}", "{{displayName}}"],
        integrated: true,
      },
      {
        id: "welcome-client",
        name: "Welcome — new client",
        subject: "Welcome to Remote Air Service",
        preheader: "Your client account is ready.",
        body: "Your client account is ready. Post your first job when you are ready.",
        variables: ["{{role}}", "{{displayName}}"],
        integrated: true,
      },
      {
        id: "mission-approved",
        name: "Mission approved",
        subject: "Job approved",
        preheader: "Your job is open for pilot applications.",
        body: '"{{jobTitle}}" is now open for pilot applications.',
        variables: ["{{jobTitle}}", "{{jobId}}"],
        integrated: true,
      },
      {
        id: "payout-sent",
        name: "Payout sent",
        subject: "Payout record available",
        preheader: "Your payout record is ready.",
        body: "Your payout record is available under Payments after booking completion.",
        variables: ["{{bookingId}}", "{{amount}}"],
        integrated: false,
      },
      {
        id: "dispute-opened",
        name: "Dispute opened",
        subject: "Dispute opened",
        preheader: "A booking dispute requires review.",
        body: "A dispute has been opened on booking {{bookingId}}. Moderators will review the case.",
        variables: ["{{bookingId}}", "{{reason}}"],
        integrated: true,
      },
      {
        id: "certificate-issued",
        name: "Certificate issued",
        subject: "Certificate issued",
        preheader: "A new certificate is available.",
        body: "A certificate has been issued to your pilot account. Download it from Certificates.",
        variables: ["{{certificateId}}", "{{templateName}}"],
        integrated: true,
      },
    ],
    security: persisted.security,
    integrations: [
      {
        id: "stripe",
        name: "STRIPE",
        status: envConfigured("STRIPE_SECRET_KEY") ? "connected" : "not_configured",
        detail: describeStripeKeyMode(),
      },
      {
        id: "smtp",
        name: "SMTP EMAIL",
        status: isEmailDeliveryConfigured() ? "connected" : "not_configured",
        detail: isEmailDeliveryConfigured()
          ? "Hostinger / SMTP transactional delivery"
          : "Console logging only — configure SMTP_* on Vercel",
      },
      ...(isR2Configured()
        ? [
            {
              id: "cloudflare-r2",
              name: "CLOUDFLARE R2",
              status: "connected" as const,
              detail: envConfigured("R2_PUBLIC_BASE_URL")
                ? "Primary object storage (private + public uploads)"
                : "Configured — set R2_PUBLIC_BASE_URL for public media URLs",
            },
          ]
        : []),
      ...(envConfigured("BLOB_READ_WRITE_TOKEN")
        ? [
            {
              id: "vercel-blob",
              name: "VERCEL BLOB",
              status: isR2Configured()
                ? ("configured" as const)
                : ("connected" as const),
              detail: isR2Configured()
                ? "Fallback when R2 is unavailable"
                : "Upload storage for verifications, portfolio, and shop",
            },
          ]
        : []),
    ],
    contentStats: await buildContentStats(),
    persistenceMode: "persisted",
  };
}
