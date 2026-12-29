import Link from "next/link";
import { redirect } from "next/navigation";
import { requireCircleCardUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { CIRCLE_CARD_PLAN_ORDER, selectCircleCardsWithinPlan } from "@/lib/circle-card/plan-policy";
import { loadCircleCardAccessForUser } from "@/server/circle-card";
import { buildCircleCardProHref } from "@/lib/circle-card/pro-intent";
import { CircleCardShareButton } from "@/components/circle-card/circle-card-share-button";
import { absoluteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Share & insights | Circle Card", robots: { index: false, follow: false } };

const metrics = [
  ["CARD_VIEW","Card views"], ["CUSTOM_LINK_CLICK","Link taps"], ["WEBSITE_CLICK","Website taps"],
  ["EMAIL_CLICK","Email taps"], ["PHONE_CLICK","Call taps"], ["VCARD_DOWNLOAD","Contact downloads"],
  ["WALLET_SAVE","Wallet saves"], ["SHARE","Shares"]
] as const;

export default async function Insights({searchParams}: {searchParams: Promise<{card?: string; days?: string}>}) {
  const session = await requireCircleCardUser();
  if (!session.user.id) redirect("/login");
  const [access, owned, params] = await Promise.all([
    loadCircleCardAccessForUser(session.user.id),
    prisma.circleCard.findMany({
      where: {userId:session.user.id, archivedAt:null},
      select: { id:true, slug:true, fullName:true, businessName:true, cardType:true, isPublished:true,
        isDefaultCard:true, isPrimary:true, displayOrder:true, createdAt:true },
      orderBy:[...CIRCLE_CARD_PLAN_ORDER]
    }), searchParams
  ]);
  const cards = selectCircleCardsWithinPlan(owned, access.limits.circleCards).filter(item=>item.isPublished);
  const card = cards.find(item=>item.id===params.card) ?? cards[0];
  if (!card) return <main className="page-shell py-10"><h1 className="text-3xl">Share your first card</h1>
    <Link className="mt-5 inline-block underline" href="/dashboard/circle-card?section=my-card">Finish your card to start tracking activity</Link></main>;
  const pro = access.hasProAccess;
  const days = pro && params.days==="30" ? 30 : 7;
  const end = new Date();
  const start = new Date(end.getTime()-days*86400000);
  async function totals(cardId: string, from: Date, until: Date) {
    const rows = await prisma.circleCardEvent.groupBy({
      by:["eventType"], where:{cardId, createdAt:{gte:from, lt:until},eventType:{in:metrics.map(([key])=>key)}},
      _count:{_all:true}
    });
    return new Map(rows.map(row=>[row.eventType,row._count._all] as const));
  }
  const [current,previous] = await Promise.all([
    totals(card.id,start,end),
    pro ? totals(card.id,new Date(start.getTime()-days*86400000),start) : null
  ]);
  const url=absoluteUrl("/card/"+card.slug);
  const href=(id:string, period:number)=>"/dashboard/circle-card/insights?card="+encodeURIComponent(id)+"&days="+period;
  const contact=(current.get("EMAIL_CLICK")??0)+(current.get("PHONE_CLICK")??0);
  const views=current.get("CARD_VIEW")??0;
  return <main className="page-shell mx-auto max-w-5xl space-y-6 px-4 py-8">
    <h1 className="font-display text-3xl sm:text-5xl">Share &amp; insights</h1>
    {cards.length>1 && <nav aria-label="Choose a profile" className="flex flex-wrap gap-3">
      {cards.map(item=><Link key={item.id} href={href(item.id,days)} aria-current={card.id===item.id?"page":undefined}
        className="rounded-xl border border-white/20 px-4 py-3 aria-[current=page]:border-gold">{item.businessName || item.fullName} · {item.cardType}</Link>)}
    </nav>}
    <section className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-gold/30 bg-gradient-to-br from-card to-background p-6">
      <div className="min-w-0 break-words"><h2 className="text-2xl font-semibold">{card.businessName || card.fullName}</h2>
        <a href={url} className="break-all text-sm text-gold underline">{url}</a></div>
      <CircleCardShareButton cardId={card.id} publicUrl={url} title={card.businessName || card.fullName} analyticsSource="owner_insights" label="Show QR or share" />
    </section>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">Last {days} days</h2>
      {pro && <Link href={href(card.id,days===7?30:7)} className="underline">Show {days===7?30:7} days</Link>}
    </div>
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {metrics.map(([key,label])=>{
        const count=current.get(key)??0;
        const difference=count-(previous?.get(key)??0);
        return <div key={key} className="rounded-2xl border border-white/10 bg-card p-4">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="mt-2 text-3xl font-semibold tabular-nums">{count.toLocaleString("en-GB")}</dd>
          {previous && <dd className="mt-2 text-xs text-silver">{difference>0?"+":""}{difference} vs prior {days} days</dd>}
        </div>;
      })}
    </dl>
    <p className="text-sm text-muted">Counts include repeat actions. Call and email taps do not confirm enquiries or sales.</p>
    <section className="rounded-2xl border border-white/15 p-5">
      <h2 className="mb-2 font-semibold">What to try next</h2>
      <p>{!views ? "Share this card in your bio or show its QR code at your next meeting." :
        !contact ? "Put your preferred way to get in touch near the top and give visitors a specific reason to use it." :
        "Compare your call and email taps with your enquiries to see which route brings you work."}</p>
      <Link href={"/dashboard/circle-card?section=my-card&cardId="+card.id} className="mt-3 inline-block underline">Edit card</Link>
    </section>
    {!pro && <Link className="inline-block text-gold underline" href={buildCircleCardProHref()}>Compare periods and see 30 days with Pro</Link>}
  </main>;
}
