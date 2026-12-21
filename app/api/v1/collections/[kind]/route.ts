import { errorResponse } from "@/lib/api";
import { collectionListResponse } from "@/lib/collection-list";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ kind: string }> },
) {
  try {
    const { kind } = await params;
    return await collectionListResponse(kind, new URL(request.url).searchParams);
  } catch (error) {
    return errorResponse(error);
  }
}
