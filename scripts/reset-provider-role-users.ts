/**
 * Wipe demo/@dronepilot.local users and recreate one account per login +
 * provider organizational role for UAT.
 *
 * Usage: npx tsx scripts/reset-provider-role-users.ts
 * Dry run: DRY_RUN=1 npx tsx scripts/reset-provider-role-users.ts
 */
import "dotenv/config";
import { hash } from "bcryptjs";
import { createPrismaClient } from "../src/lib/create-prisma-client";
import { deleteMemberUser } from "../src/lib/admin/delete-member-user";
import {
  PROVIDER_ORG_ROLE_DEFINITIONS,
  accessLevelRank,
  getProviderOrgRoleDefinition,
  type ProviderOrgAccessLevel,
  type ProviderOrgRole,
} from "../src/lib/admin/provider-org-roles";
import {
  enrollPilotInTierCode,
  seedMembershipTiers,
} from "../src/lib/membership/seed-tiers";
import { assignMemberNumberToUser } from "../src/lib/members/assign-member-number";

const prisma = createPrismaClient();
const PASSWORD = "Demo123!";
const DOMAIN = "dronepilot.local";
const dryRun = process.env.DRY_RUN?.trim() === "1";

type OrgSeed = {
  emailLocal: string;
  displayName: string;
  role: ProviderOrgRole;
  tierCode: string;
  unitLabel: string;
};

const ORG_SEEDS: OrgSeed[] = PROVIDER_ORG_ROLE_DEFINITIONS.map((def) => {
  const slug = def.role.replace(/_/g, "-");
  return {
    emailLocal: slug,
    displayName: def.label,
    role: def.role,
    tierCode:
      def.role.includes("group") || def.role.includes("headquarters")
        ? "A6_CAPTAIN"
        : def.role.includes("squadron")
          ? "A5_FIRST_OFFICER"
          : "A4_SENIOR_FLIGHT_OFFICER",
    unitLabel:
      def.role.includes("flight")
        ? "Austin Flight"
        : def.role.includes("squadron")
          ? "Texas Squadron"
          : def.role.includes("group")
            ? "Southwest Group"
            : def.role.includes("wing")
              ? "North America Wing"
              : "Headquarters",
  };
});

async function hardDeleteUser(userId: string, actorId: string) {
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true },
  });
  if (!target) return;

  if (target.role === "super_admin") {
    // Super Admin is blocked in deleteMemberUser — wipe directly for demo reset.
    await prisma.user.delete({ where: { id: userId } });
    console.log(`hard-deleted super_admin ${target.email}`);
    return;
  }

  const result = await deleteMemberUser(userId, actorId, { forceHard: true });
  if (!result.ok) {
    // Fallback: try direct delete for orphaned/broken graphs.
    try {
      await prisma.user.delete({ where: { id: userId } });
      console.log(`direct-deleted ${target.email}`);
    } catch (err) {
      console.error(`FAILED ${target.email}: ${result.error}`, err);
    }
    return;
  }
  console.log(`deleted ${result.email} (${result.mode})`);
}

async function createPilot(input: {
  email: string;
  displayName: string;
  passwordHash: string;
  tierCode: string;
  instructorAddonActive?: boolean;
  licenseSuffix: string;
}) {
  const now = new Date();
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash: input.passwordHash,
      role: "pilot",
      status: "active",
      emailVerifiedAt: now,
    },
  });
  await assignMemberNumberToUser(user.id);
  const profile = await prisma.pilotProfile.create({
    data: {
      userId: user.id,
      displayName: input.displayName,
      bio: `${input.displayName} — role UAT account.`,
      locationCity: "Austin",
      locationRegion: "TX",
      locationCountry: "United States",
      serviceRadiusKm: 80,
      servicesOffered: JSON.stringify(["inspection", "aerial_photo"]),
      hourlyRateMin: 150,
      hourlyRateMax: 350,
      licenseNumber: `ROLE-${input.licenseSuffix}`,
      licenseCountry: "United States",
      status: "approved",
      complianceAcceptedAt: now,
      onboardingCompletedAt: now,
      isPublic: true,
      instructorAddonActive: Boolean(input.instructorAddonActive),
      instructorAddonPeriodEnd: input.instructorAddonActive
        ? new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000)
        : null,
      profileExtrasJson: JSON.stringify({
        callSign: input.licenseSuffix.slice(0, 8).toUpperCase(),
        languages: "English",
        mainDrones: ["DJI Mavic 3 Enterprise"],
        payloads: ["RGB"],
        localChipIds: [],
        avatarUrl: null,
      }),
    },
  });
  await enrollPilotInTierCode(prisma, profile.id, input.tierCode);
  return { user, profile };
}

async function assignOrgRole(input: {
  pilotProfileId: string;
  userId: string;
  role: ProviderOrgRole;
  unitLabel: string;
  actorUserId: string;
}) {
  const def = getProviderOrgRoleDefinition(input.role);
  await prisma.pilotOrgAppointment.upsert({
    where: {
      pilotProfileId_role: {
        pilotProfileId: input.pilotProfileId,
        role: input.role,
      },
    },
    create: {
      pilotProfileId: input.pilotProfileId,
      role: input.role,
      accessLevel: def.accessLevel,
      unitLabel: input.unitLabel,
      note: "Seeded for role UAT",
      assignedByUserId: input.actorUserId,
    },
    update: {
      accessLevel: def.accessLevel,
      unitLabel: input.unitLabel,
      note: "Seeded for role UAT",
      assignedByUserId: input.actorUserId,
    },
  });

  const all = await prisma.pilotOrgAppointment.findMany({
    where: { pilotProfileId: input.pilotProfileId },
    select: { accessLevel: true },
  });
  let best: ProviderOrgAccessLevel = "none";
  for (const row of all) {
    const level = row.accessLevel as ProviderOrgAccessLevel;
    if (accessLevelRank(level) > accessLevelRank(best)) best = level;
  }
  const nextRole =
    best === "admin" ? "admin" : best === "moderator" ? "moderator" : "pilot";
  await prisma.user.update({
    where: { id: input.userId },
    data: { role: nextRole },
  });
  return def.accessLevel;
}

async function main() {
  console.log(dryRun ? "DRY RUN" : "RESET PROVIDER ROLE USERS");

  const existing = await prisma.user.findMany({
    where: {
      OR: [
        { email: { endsWith: `@${DOMAIN}` } },
        { email: { startsWith: "qa." } },
        { email: { contains: "dronepilot.local" } },
      ],
    },
    select: { id: true, email: true, role: true },
    orderBy: { email: "asc" },
  });

  console.log(`demo/qa users found=${existing.length}`);
  for (const u of existing) {
    console.log(`  - ${u.email} (${u.role})`);
  }
  if (dryRun) return;

  await seedMembershipTiers(prisma);

  // Temporary actor for deletes (create if missing).
  let actor = await prisma.user.findFirst({
    where: { role: "super_admin" },
    select: { id: true, email: true },
  });
  if (!actor) {
    const passwordHash = await hash(PASSWORD, 12);
    actor = await prisma.user.create({
      data: {
        email: `temp-actor-${Date.now()}@${DOMAIN}`,
        passwordHash,
        role: "super_admin",
        status: "active",
        emailVerifiedAt: new Date(),
      },
      select: { id: true, email: true },
    });
    console.log(`created temp actor ${actor.email}`);
  }

  for (const u of existing) {
    if (u.id === actor.id) continue;
    await hardDeleteUser(u.id, actor.id);
  }
  // Delete actor last if it was a demo email.
  if (actor.email.endsWith(`@${DOMAIN}`)) {
    await prisma.user.delete({ where: { id: actor.id } }).catch(() => undefined);
  }

  const passwordHash = await hash(PASSWORD, 12);
  const now = new Date();
  const created: Array<{ email: string; note: string }> = [];

  // Super Admin
  const admin = await prisma.user.create({
    data: {
      email: `admin@${DOMAIN}`,
      passwordHash,
      role: "super_admin",
      status: "active",
      emailVerifiedAt: now,
    },
  });
  await assignMemberNumberToUser(admin.id);
  created.push({ email: admin.email, note: "super_admin" });

  // Ops Admin (staff only)
  const ops = await prisma.user.create({
    data: {
      email: `ops@${DOMAIN}`,
      passwordHash,
      role: "admin",
      status: "active",
      emailVerifiedAt: now,
    },
  });
  await assignMemberNumberToUser(ops.id);
  created.push({ email: ops.email, note: "admin (staff)" });

  // Moderator (staff only)
  const mod = await prisma.user.create({
    data: {
      email: `moderator@${DOMAIN}`,
      passwordHash,
      role: "moderator",
      status: "active",
      emailVerifiedAt: now,
    },
  });
  await assignMemberNumberToUser(mod.id);
  created.push({ email: mod.email, note: "moderator (staff)" });

  // Client
  const clientUser = await prisma.user.create({
    data: {
      email: `client@${DOMAIN}`,
      passwordHash,
      role: "client",
      status: "active",
      emailVerifiedAt: now,
    },
  });
  await assignMemberNumberToUser(clientUser.id);
  await prisma.clientProfile.create({
    data: {
      userId: clientUser.id,
      companyName: "Role UAT Client Co",
      contactName: "Role UAT Client",
      phone: "+1-512-555-0100",
      billingAddress: JSON.stringify({
        line1: "200 Congress Ave",
        city: "Austin",
        region: "TX",
        country: "United States",
        postalCode: "78701",
      }),
      status: "active",
      onboardingCompletedAt: now,
      preferencesJson: JSON.stringify({
        projectTypes: ["Inspection"],
        logoPath: null,
      }),
    },
  });
  created.push({ email: clientUser.email, note: "client" });

  // Basic pilot
  await createPilot({
    email: `pilot@${DOMAIN}`,
    displayName: "Basic Pilot",
    passwordHash,
    tierCode: "A3_FLIGHT_OFFICER",
    licenseSuffix: "BASIC",
  });
  created.push({ email: `pilot@${DOMAIN}`, note: "pilot A-3" });

  // Instructor (purchase flag)
  await createPilot({
    email: `instructor@${DOMAIN}`,
    displayName: "Instructor Pilot",
    passwordHash,
    tierCode: "A4_SENIOR_FLIGHT_OFFICER",
    instructorAddonActive: true,
    licenseSuffix: "INSTR",
  });
  created.push({
    email: `instructor@${DOMAIN}`,
    note: "instructor add-on A-4",
  });

  // Provider org appointments
  for (const seed of ORG_SEEDS) {
    const email = `${seed.emailLocal}@${DOMAIN}`;
    const { user, profile } = await createPilot({
      email,
      displayName: seed.displayName,
      passwordHash,
      tierCode: seed.tierCode,
      licenseSuffix: seed.emailLocal.slice(0, 10).toUpperCase(),
    });
    const access = await assignOrgRole({
      pilotProfileId: profile.id,
      userId: user.id,
      role: seed.role,
      unitLabel: seed.unitLabel,
      actorUserId: admin.id,
    });
    created.push({
      email: user.email,
      note: `${seed.displayName} → ${access}`,
    });
  }

  console.log("\nCreated accounts (password for all: Demo123!):\n");
  for (const row of created) {
    console.log(`  ${row.email.padEnd(42)} ${row.note}`);
  }
  console.log("");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
