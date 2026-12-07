import type { PrismaClient } from "@/generated/prisma/client";
import {
  mediaKitTreeCounts,
  NA_MEDIA_KIT_GROUPS,
} from "@/lib/org/na-media-kit-tree";

function flightCode(squadronCode: string, city: string): string {
  return `${squadronCode}-${city
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;
}

/** Idempotent upsert of the North America Media Kit org tree. */
export async function seedNorthAmericaOrgTree(prisma: PrismaClient) {
  const expected = mediaKitTreeCounts();
  let groupSort = 0;
  for (const group of NA_MEDIA_KIT_GROUPS) {
    const groupRow = await prisma.orgGroup.upsert({
      where: { code: group.code },
      create: {
        code: group.code,
        name: group.name,
        sortOrder: groupSort,
      },
      update: {
        name: group.name,
        sortOrder: groupSort,
      },
    });
    groupSort += 1;

    let squadronSort = 0;
    for (const squadron of group.squadrons) {
      const squadronRow = await prisma.orgSquadron.upsert({
        where: { code: squadron.code },
        create: {
          code: squadron.code,
          name: squadron.name,
          regionCode: squadron.regionCode ?? null,
          sortOrder: squadronSort,
          groupId: groupRow.id,
        },
        update: {
          name: squadron.name,
          regionCode: squadron.regionCode ?? null,
          sortOrder: squadronSort,
          groupId: groupRow.id,
        },
      });
      squadronSort += 1;

      let flightSort = 0;
      for (const city of squadron.flights) {
        const code = flightCode(squadron.code, city);
        await prisma.orgFlight.upsert({
          where: { code },
          create: {
            code,
            name: city,
            sortOrder: flightSort,
            squadronId: squadronRow.id,
          },
          update: {
            name: city,
            sortOrder: flightSort,
            squadronId: squadronRow.id,
          },
        });
        flightSort += 1;
      }
    }
  }

  return expected;
}
