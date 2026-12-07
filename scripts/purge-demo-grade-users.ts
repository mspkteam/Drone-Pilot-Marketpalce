/**
 * Manual pre-submission cleanup for QA demo accounts mentioned in the
 * Platform Milestone Call Summary ("demo a6", "demo a7").
 *
 * Dry-run by default. Pass --execute to delete.
 *
 *   npx tsx --env-file=.env.local scripts/purge-demo-grade-users.ts
 *   npx tsx --env-file=.env.local scripts/purge-demo-grade-users.ts --execute
 */
import { createPrismaClient } from "../src/lib/create-prisma-client";

const TARGET_EMAILS = [
  "pilot-a6@dronepilot.local",
  "pilot-a7@dronepilot.local",
  "demo-a6@dronepilot.local",
  "demo-a7@dronepilot.local",
  "demoa6@dronepilot.local",
  "demoa7@dronepilot.local",
];

async function main() {
  const execute = process.argv.includes("--execute");
  const prisma = createPrismaClient();
  try {
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { email: { in: TARGET_EMAILS } },
          { email: { contains: "demo-a6", mode: "insensitive" } },
          { email: { contains: "demo-a7", mode: "insensitive" } },
          { email: { contains: "demo a6", mode: "insensitive" } },
          { email: { contains: "demo a7", mode: "insensitive" } },
        ],
      },
      select: { id: true, email: true, role: true, status: true },
    });

    console.log(`Found ${users.length} candidate user(s):`);
    for (const user of users) {
      console.log(` - ${user.email} (${user.role}, ${user.status})`);
    }

    if (!execute) {
      console.log("Dry run only. Re-run with --execute to delete.");
      return;
    }

    for (const user of users) {
      await prisma.user.delete({ where: { id: user.id } });
      console.log(`Deleted ${user.email}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
