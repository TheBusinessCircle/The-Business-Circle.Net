import { prisma } from "@/lib/prisma";
import { channels, canReadTotals } from "@/lib/circle-card/soc";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  if (!canReadTotals(request.headers.get("authorization"), process.env.CIRCLE_SOC_REPORT_TOKEN)) {
    return new Response(null, { status: 401, headers });
  }
  const now = new Date();
  const since = new Date(now.getTime() - 7 * 86400000);
  const rows = await prisma.siteEvent.groupBy({
    by: ["path"],
    where: {
      eventName: "circle_studio_registration",
      path: { in: channels },
      createdAt: { gte: since, lt: now }
    },
    _count: { _all: true }
  });
  const registrations = Object.fromEntries(channels.map(channel => [
    channel, rows.find(row => row.path === channel)?._count._all ?? 0
  ]));
  return Response.json({ since, until: now, registrations }, { headers });
}
