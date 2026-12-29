import { timingSafeEqual } from "node:crypto";

export const channels = ["live", "bio", "video", "partner"];

export function socCampaign(value: string | null) {
  return value && channels.includes(value) ? value : null;
}

export function canReadTotals(header: string | null, secret: string | undefined) {
  if (!header || !secret || secret.length < 32) return false;
  const expected = Buffer.from("Bearer " + secret);
  const received = Buffer.from(header);
  return received.length === expected.length && timingSafeEqual(received, expected);
}
