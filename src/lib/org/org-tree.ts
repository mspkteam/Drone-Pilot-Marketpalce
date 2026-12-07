import { prisma } from "@/lib/db";

export type OrgTreeFlightDto = {
  id: string;
  code: string;
  name: string;
};

export type OrgTreeSquadronDto = {
  id: string;
  code: string;
  name: string;
  regionCode: string | null;
  flights: OrgTreeFlightDto[];
};

export type OrgTreeGroupDto = {
  id: string;
  code: string;
  name: string;
  squadrons: OrgTreeSquadronDto[];
};

export async function getOrgTree(): Promise<OrgTreeGroupDto[]> {
  const groups = await prisma.orgGroup.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      squadrons: {
        orderBy: { sortOrder: "asc" },
        include: {
          flights: { orderBy: { sortOrder: "asc" } },
        },
      },
    },
  });

  return groups.map((group) => ({
    id: group.id,
    code: group.code,
    name: group.name,
    squadrons: group.squadrons.map((squadron) => ({
      id: squadron.id,
      code: squadron.code,
      name: squadron.name,
      regionCode: squadron.regionCode,
      flights: squadron.flights.map((flight) => ({
        id: flight.id,
        code: flight.code,
        name: flight.name,
      })),
    })),
  }));
}

/** Map pilot location region (state code or name) to a squadron id when possible. */
export async function findSquadronIdForPilotLocation(input: {
  locationRegion?: string | null;
  locationCountry?: string | null;
}): Promise<string | null> {
  const region = input.locationRegion?.trim();
  if (!region) return null;

  const byCode = await prisma.orgSquadron.findFirst({
    where: {
      OR: [
        { regionCode: { equals: region, mode: "insensitive" } },
        { name: { equals: `${region} Squadron`, mode: "insensitive" } },
        { name: { equals: region, mode: "insensitive" } },
        { code: { equals: region.toLowerCase().replace(/\s+/g, "-"), mode: "insensitive" } },
      ],
    },
    select: { id: true },
  });
  return byCode?.id ?? null;
}
