import { prisma } from "@/lib/db";
import { computeJobVisibleAt } from "@/lib/membership/membership";
import { sendNotification } from "@/lib/notifications/notify";

/** Slightly longer than the daily Hobby cron so unlocks are not missed between runs. */
export const JOB_UNLOCK_LOOKBACK_MS = 26 * 60 * 60 * 1000;

export type JobUnlockWindow = {
  windowStart: Date;
  windowEnd: Date;
};

/** Jobs whose unlock instant falls in (now − lookback, now] for a given delay. */
export function jobUnlockApprovalWindow(
  now: Date,
  delayHours: number,
  lookbackMs: number = JOB_UNLOCK_LOOKBACK_MS,
): JobUnlockWindow {
  const delayMs = delayHours * 60 * 60 * 1000;
  const windowEnd = new Date(now.getTime() - delayMs);
  const windowStart = new Date(windowEnd.getTime() - lookbackMs);
  return { windowStart, windowEnd };
}

export function jobUnlockedInWindow(
  approvedAt: Date,
  delayHours: number,
  now: Date,
  lookbackMs: number = JOB_UNLOCK_LOOKBACK_MS,
): boolean {
  const visibleAt = computeJobVisibleAt(approvedAt, delayHours).getTime();
  const oldest = now.getTime() - lookbackMs;
  return visibleAt > oldest && visibleAt <= now.getTime();
}

async function alreadyNotified(userId: string, jobId: string): Promise<boolean> {
  const needle = `"jobId":"${jobId}"`;
  const existing = await prisma.notification.findFirst({
    where: {
      userId,
      type: "job_unlocked",
      payload: { contains: needle },
    },
    select: { id: true },
  });
  return existing != null;
}

export type ProcessJobUnlockNotificationsResult = {
  plans: number;
  jobsConsidered: number;
  notified: number;
  skippedDuplicate: number;
};

/**
 * Notify pilots when grade visibility delay expires and a job becomes browseable.
 */
export async function processJobUnlockNotifications(
  now: Date = new Date(),
  lookbackMs: number = JOB_UNLOCK_LOOKBACK_MS,
): Promise<ProcessJobUnlockNotificationsResult> {
  const plans = await prisma.subscriptionPlan.findMany({
    where: { isActive: true, canViewJobs: true },
    select: {
      id: true,
      jobVisibilityDelayHours: true,
      subscriptions: {
        where: {
          status: "active",
          currentPeriodEnd: { gt: now },
          pilotProfile: { user: { status: "active", role: "pilot" } },
        },
        select: {
          pilotProfile: {
            select: {
              userId: true,
              displayName: true,
            },
          },
        },
      },
    },
  });

  let jobsConsidered = 0;
  let notified = 0;
  let skippedDuplicate = 0;

  for (const plan of plans) {
    if (plan.subscriptions.length === 0) continue;

    const { windowStart, windowEnd } = jobUnlockApprovalWindow(
      now,
      plan.jobVisibilityDelayHours,
      lookbackMs,
    );

    const jobs = await prisma.job.findMany({
      where: {
        status: { in: ["open", "in_bidding"] },
        approvedAt: {
          gt: windowStart,
          lte: windowEnd,
        },
      },
      select: {
        id: true,
        title: true,
        approvedAt: true,
      },
    });

    jobsConsidered += jobs.length;
    if (jobs.length === 0) continue;

    for (const job of jobs) {
      if (!job.approvedAt) continue;
      if (
        !jobUnlockedInWindow(
          job.approvedAt,
          plan.jobVisibilityDelayHours,
          now,
          lookbackMs,
        )
      ) {
        continue;
      }

      for (const sub of plan.subscriptions) {
        const userId = sub.pilotProfile.userId;
        if (await alreadyNotified(userId, job.id)) {
          skippedDuplicate += 1;
          continue;
        }

        await sendNotification({
          userId,
          type: "job_unlocked",
          title: "New mission unlocked",
          body: `"${job.title}" is now visible for your grade. Open the marketplace to review and bid.`,
          payload: { jobId: job.id },
        });
        notified += 1;
      }
    }
  }

  return {
    plans: plans.length,
    jobsConsidered,
    notified,
    skippedDuplicate,
  };
}
