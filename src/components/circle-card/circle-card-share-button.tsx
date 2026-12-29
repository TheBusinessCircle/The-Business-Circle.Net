"use client";

import { useRef, useState } from "react";
import { Share2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { CircleCardEventTypeValue } from "@/lib/circle-card/analytics-events";
import { trackCircleCardEvent } from "@/lib/circle-card/analytics-client";
import { cn } from "@/lib/utils";

type CircleCardShareButtonProps = {
  title: string;
  publicUrl: string;
  cardId?: string;
  text?: string;
  label?: string;
  analyticsSource?: string;
  eventType?: CircleCardEventTypeValue;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  buttonClassName?: string;
  statusClassName?: string;
  hideStatus?: boolean;
};

function copyToClipboard(value: string) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(value);
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "true");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    if (!document.execCommand("copy")) throw new Error("Copy unavailable");
  } finally {
    textarea.remove();
  }
  return Promise.resolve();
}

export function CircleCardShareButton({
  title,
  publicUrl,
  cardId,
  text = "Save or share this Circle Card from The Business Circle.",
  label = "Share Card",
  analyticsSource = "public_card",
  eventType = "SHARE",
  variant = "outline",
  size = "default",
  className,
  buttonClassName,
  statusClassName,
  hideStatus = false
}: CircleCardShareButtonProps) {
  const [status, setStatus] = useState<string | null>(null);

  const [native, setNative] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [qr, setQr] = useState("");
  const [qrFailed, setQrFailed] = useState(false);

  async function showCode() {
    setNative(typeof navigator.share === "function");
    setStatus(null);
    setQr("");
    setQrFailed(false);
    dialog.current?.showModal();
    try {
      const { default: QRCode } = await import("qrcode");
      setQr(await QRCode.toDataURL(publicUrl, { margin: 4, width: 512 }));
    } catch {
      setQrFailed(true);
    }
  }

  async function shareCard(copyOnly = false) {
    setStatus(null);
    try {
      if (!copyOnly && navigator.share && (!navigator.canShare || navigator.canShare({ title, text, url: publicUrl }))) {
        await navigator.share({
          title,
          text,
          url: publicUrl
        });
        if (cardId) {
          trackCircleCardEvent({
            cardId,
            eventType,
            metadata: {
              method: "native",
              source: analyticsSource
            }
          });
        }
        setStatus("Shared");
        return;
      }

      await copyToClipboard(publicUrl);
      if (cardId) {
        trackCircleCardEvent({
          cardId,
          eventType,
          metadata: {
            method: "copy_link",
            source: analyticsSource
          }
        });
      }
      setStatus("Link copied");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setStatus("Select and copy the link below.");
    }
  }

  return (
    <div className={cn("space-y-1", className)}>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={cn("w-full gap-2", buttonClassName)}
        onClick={showCode} aria-haspopup="dialog"
      >
        <Share2 size={16} />
        {label}
      </Button>
      <dialog ref={dialog} aria-label="Share Circle Card" className="m-auto w-[min(90vw,360px)] rounded-3xl border border-white/20 bg-card p-5 text-foreground backdrop:bg-black/70">
        <div className="flex items-center justify-between gap-2">
          <strong className="break-words">{title}</strong>
          <button type="button" className="min-h-11 px-2" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        {qr ? <><img alt="Scan to open this card" width={512} height={512} className="my-4 w-full rounded-xl" src={qr} />
          <a href={qr} download="circle-card-qr.png" className="block py-2 text-center underline">Download QR code</a></> :
          <p role="status">{qrFailed ? "QR unavailable. Copy the link below." : "Preparing QR code…"}</p>}
        <input readOnly value={publicUrl} aria-label="Card link" onFocus={event => event.currentTarget.select()} className="w-full rounded-lg bg-background p-3 text-base" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" onClick={() => shareCard(true)}>Copy link</Button>
          {native && <Button type="button" variant="outline" onClick={() => shareCard()}>Share via…</Button>}
        </div>
        <p role="status" className="mt-2 text-sm">{status}</p>
      </dialog>
      {status && !hideStatus ? (
        <p role="status" className={cn("text-center text-xs text-muted", statusClassName)}>{status}</p>
      ) : null}
    </div>
  );
}
