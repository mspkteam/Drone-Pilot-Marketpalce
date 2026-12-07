import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/require-admin";
import { getOrgTree } from "@/lib/org/org-tree";
import { seedNorthAmericaOrgTree } from "@/lib/org/seed-na-org-tree";
import { prisma } from "@/lib/db";

/** Admin org tree for appointment unit pickers. Seeds Media Kit tree if empty. */
export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    let tree = await getOrgTree();
    if (tree.length === 0) {
      await seedNorthAmericaOrgTree(prisma);
      tree = await getOrgTree();
    }
    return NextResponse.json({
      groups: tree,
      counts: {
        groups: tree.length,
        squadrons: tree.reduce((sum, g) => sum + g.squadrons.length, 0),
        flights: tree.reduce(
          (sum, g) =>
            sum + g.squadrons.reduce((s, sq) => s + sq.flights.length, 0),
          0,
        ),
      },
    });
  } catch (err) {
    console.error("[admin/org-tree]", err);
    return NextResponse.json(
      { error: "Could not load organizational tree." },
      { status: 500 },
    );
  }
}
