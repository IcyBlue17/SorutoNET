import { errorResponse, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { getTickets, ticketImageUrl } from "@/lib/catalog/items";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const region = parseRegion(getParam(params, "region"));
    const tickets = await getTickets(region);
    return ok(
      {
        region,
        count: tickets.length,
        tickets: tickets.map((ticket) => ({ ...ticket, imageUrl: ticketImageUrl(ticket) })),
      },
      { region },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
