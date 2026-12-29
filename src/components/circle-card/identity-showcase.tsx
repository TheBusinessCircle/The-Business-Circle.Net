"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CIRCLE_STUDIO_PRESETS, CIRCLE_STUDIO_ACCENTS } from "@/lib/circle-card/identity-engine";

export function IdentityShowcase({ qr }: { qr: string }) {
  const [preset, choose] = useState(CIRCLE_STUDIO_PRESETS[2]);
  const [creator, setCreator] = useState(false);
  const colour = CIRCLE_STUDIO_ACCENTS[preset.tokens.accentPalette];
  return (
    <div className="mx-auto w-full min-w-0 max-w-md">
      <div className="mb-4 flex gap-2 rounded-2xl border border-white/10 bg-black/20 p-1">
        {["Business", "Creator"].map((label, i) => (
          <button key={label} type="button" aria-pressed={creator === Boolean(i)} onClick={() => setCreator(Boolean(i))}
            className="min-h-11 flex-1 rounded-xl text-sm font-semibold aria-pressed:bg-white aria-pressed:text-slate-950">{label}</button>
        ))}
      </div>
      <div className="relative isolate overflow-hidden rounded-[2rem] border border-white/15 p-6 text-white shadow-2xl"
        style={{background: "radial-gradient(ellipse at 95% 0%, " + colour.primary + "70, transparent 63%),#0b1120"}}>
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-36 -z-10 h-72 w-72 rounded-full border opacity-30"
          style={{color:colour.accent,borderColor:"currentColor",boxShadow:"0 0 0 16px #ffffff10,0 0 0 34px #ffffff0c,0 0 0 54px #ffffff08"}} />
        <div className="mb-6 flex items-center gap-3 text-sm font-semibold">
          <Image src="/branding/circle-card-logo.png" width={32} height={32} alt="" />Circle Card
        </div>
        <div className="mb-3 grid h-16 w-16 place-items-center rounded-full text-xl font-bold text-slate-950" style={{backgroundColor:colour.accent}}>{creator ? "JK" : "AM"}</div>
        <h2 className="font-display text-3xl">{creator ? "Jamie King" : "Alex Morgan"}</h2>
        <p className="mt-1 text-sm text-slate-200">{creator ? "Travel filmmaker · London" : "Founder · Fieldwork Studio"}</p>
        <p className="mt-4 text-base">{creator ? "Short films and weekend guides for curious travellers." : "I design gardens for small spaces across Bristol."}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {(creator ? ["Latest film", "Media kit", "Collaborate"] : ["Portfolio", "Book a call", "Save contact"]).map(label =>
            <span key={label} className="rounded-full border border-white/20 bg-black/25 px-3 py-2 text-xs">{label}</span>)}
        </div>
        <Link href="/card/demo" className="mt-6 flex items-center gap-4 border-t border-white/15 pt-5">
          <Image unoptimized src={qr} alt="QR code for the demo card" width={112} height={112} className="rounded-xl" />
          <span className="text-sm font-semibold">Scan or open the demo ↗<span className="mt-1 block font-normal text-slate-300">circlecard.co.uk</span></span>
        </Link>
      </div>
      <p className="mb-3 mt-5 text-sm" aria-live="polite">Pro colour preview · {preset.label}</p>
      <div className="flex flex-wrap" role="group" aria-label="Preview Studio colours">
        {CIRCLE_STUDIO_PRESETS.map(item =>
          <button type="button" key={item.key} aria-label={item.label} title={item.label}
            aria-pressed={item.key === preset.key} onClick={() => choose(item)}
            className="grid h-11 w-11 place-items-center rounded-full border-2 border-transparent aria-pressed:border-white">
            <span className="h-7 w-7 rounded-full" style={{backgroundColor:CIRCLE_STUDIO_ACCENTS[item.tokens.accentPalette].accent}} />
          </button>)}
      </div>
    </div>
  );
}
