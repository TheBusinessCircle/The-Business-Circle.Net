import type { Metadata } from "next";
import QRCode from "qrcode";
import { IdentityShowcase } from "@/components/circle-card/identity-showcase";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ContactRound,
  QrCode,
  ScanLine,
  Star,
  UsersRound,
  WalletCards
} from "lucide-react";
import { auth } from "@/auth";
import { CircleCardInstallPrompt } from "@/components/circle-card";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  CIRCLE_CARD_DASHBOARD_PATH,
  CIRCLE_CARD_ONBOARDING_PATH
} from "@/lib/circle-card/routes";
import { createCircleCardPageMetadata } from "@/lib/circle-card/metadata";
import { normalizeCircleCardReferralCode } from "@/lib/circle-card/referral-engine";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export const metadata: Metadata = createCircleCardPageMetadata({
  title: "Circle Card",
  description:
    "Create a professional digital identity, share your QR code, save contacts in Circle Wallet, and keep relationship tools close.",
  path: "/circle-card",
  keywords: [
    "digital business card",
    "business networking card",
    "QR business card",
    "relationship wallet",
    "The Business Circle Card"
  ]
});

const HOW_IT_WORKS = [
  {
    title: "Create your card.",
    icon: ContactRound
  },
  {
    title: "Share your QR.",
    icon: QrCode
  },
  {
    title: "Save contacts.",
    icon: WalletCards
  },
  {
    title: "Build real relationships.",
    icon: UsersRound
  }
] as const;

type CircleCardLandingPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function CircleCardLandingPage({
  searchParams
}: CircleCardLandingPageProps) {
  const params = await searchParams;
  const referralCode = normalizeCircleCardReferralCode(firstValue(params.ref));

  if (referralCode) {
    redirect(`/r/${referralCode}?source=circle_card_query`);
  }

  const qr = await QRCode.toDataURL("https://circlecard.co.uk/card/demo", { width: 336, margin: 4 });
  const campaign = firstValue(params.soc);
  const channel = campaign && ["live", "bio", "video", "partner"].includes(campaign) ? campaign : "";
  const session = await auth();
  const existingCard = session?.user && !session.user.suspended
    ? await prisma.circleCard.findFirst({
        where: { userId: session.user.id, archivedAt: null },
        select: { id: true }
      })
    : null;
  const primaryCtaHref = session?.user && !session.user.suspended
    ? existingCard
      ? CIRCLE_CARD_DASHBOARD_PATH
      : CIRCLE_CARD_ONBOARDING_PATH
    : "/register?source=circle-card" + (channel ? "&soc=" + channel : "");
  const primaryCtaLabel = session?.user && !session.user.suspended
    ? existingCard
      ? "Open My Circle Card"
      : "Finish Circle Card Setup"
    : "Create Free Circle Card";

  return (
    <div className="public-page-stack">
      <section className="grid gap-6 py-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(360px,0.58fr)] lg:items-center lg:py-10">
        <div className="max-w-4xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/24 bg-gold/10 px-3 py-1 text-xs uppercase tracking-[0.08em] text-gold">
            <ScanLine size={14} />
            Digital business card · Link in bio
          </div>
          <h1 className="mt-5 font-display text-5xl leading-[0.96] text-foreground sm:text-6xl lg:text-7xl">
            One link to everything you do.
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-silver sm:text-xl">
            Share your work, your links and a way to get in touch with one Circle Card.
          </p>
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-muted">
            Put it in your bio or show your QR code in person. Visitors can save your details straight to their phone.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href={primaryCtaHref}
              className={cn(buttonVariants({ size: "lg" }), "w-full gap-2 sm:w-auto")}
            >
              {primaryCtaLabel}
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/card/demo"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full gap-2 sm:w-auto")}
            >
              View Demo Card
              <QrCode size={16} />
            </Link>
          </div>
          <a href={session?.user ? "/dashboard/circle-card/studio" : "/studio/index.html" + (channel ? "?soc=" + channel : "")} className="mt-5 inline-block font-semibold underline underline-offset-4">
            {session?.user ? "Open Circle Studio" : "Design a card before signing up"}
          </a>
          <CircleCardInstallPrompt className="mt-5 max-w-xl" />
        </div>

        <IdentityShowcase qr={qr} />
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        {HOW_IT_WORKS.map((item) => (
          <div key={item.title} className="rounded-2xl border border-silver/14 bg-card/62 p-5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-silver/16 bg-background/28 text-silver">
              <item.icon size={17} />
            </span>
            <p className="mt-4 text-base font-semibold text-foreground">{item.title}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-2xl border border-silver/14 bg-card/62 p-6">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-gold/24 bg-gold/10 text-gold">
            <WalletCards size={18} />
          </div>
          <h2 className="mt-5 font-display text-3xl text-foreground">Circle Wallet</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Keep cards together, mark favourites and add a note about where you met.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-silver/14 bg-background/22 p-5">
            <Building2 size={18} className="text-silver" />
            <h3 className="mt-4 font-display text-xl text-foreground">Your work, in one place</h3>
            <p className="mt-2 text-sm text-muted">
              Give customers a direct route to your services, portfolio and booking links.
            </p>
          </div>
          <div className="rounded-2xl border border-silver/14 bg-background/22 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <BadgeCheck size={18} className="text-gold" />
              <Star size={18} className="text-silver" />
            </div>
            <h3 className="mt-4 font-display text-xl text-foreground">Make the next move</h3>
            <p className="mt-2 text-sm text-muted">
              Keep a reminder of what you discussed so your next conversation starts where you left off.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-gold/24 bg-gold/10 p-6 sm:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.08em] text-gold">Circle Card</p>
            <h2 className="mt-2 font-display text-3xl text-foreground">
              Start with a free Circle Card.
            </h2>
          </div>
          <Link href={primaryCtaHref}>
            <Button className="w-full gap-2 md:w-auto">
              {primaryCtaLabel}
              <ArrowRight size={16} />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
