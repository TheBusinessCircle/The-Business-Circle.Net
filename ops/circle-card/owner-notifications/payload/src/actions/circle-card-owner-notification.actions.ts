"use server";
import { redirect } from "next/navigation";
import { sendOwnerPersonalisationCampaign } from "@/server/circle-card/owner-notification-campaign.service";

export async function sendOwnerPersonalisationCampaignAction(form:FormData) {
  const path = "/app/owner/notifications";
  const token = form.get("audience");
  if(typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token) || form.get("confirm") !== "yes") redirect(path+"?result=changed");
  const result = await sendOwnerPersonalisationCampaign(token);
  redirect(path+(result.status==="sent"?"?sent="+result.count:"?result=changed"));
}
