import { errorResponse, ok } from "@/lib/api";
import { REGIONS } from "@/lib/catalog/regions";
import { getPartition, getRootManifest, UPSTREAM_BASE } from "@/lib/catalog/upstream";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const root = await getRootManifest();
    const regions = await Promise.all(
      REGIONS.map(async (region) => {
        const partition = await getPartition(region.id);
        return {
          ...region,
          revision: partition.revision,
          generatedAt: partition.generatedAt ?? null,
          modules: Object.fromEntries(
            Object.entries(partition.modules).map(([name, spec]) => [
              name,
              { count: spec.count ?? null, bytes: spec.bytes ?? null },
            ]),
          ),
          sources: partition.sources ?? [],
        };
      }),
    );
    return ok(
      { regions },
      { upstream: UPSTREAM_BASE, rootRevision: root.revision, rootGeneratedAt: root.generatedAt ?? null },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
