import { campaignTitle, campaignMessage } from "@/lib/circle-card/owner-notification-campaign";
import { getOwnerNotificationPreview } from "@/server/circle-card/owner-notification-campaign.service";
import { sendOwnerPersonalisationCampaignAction } from "@/actions/circle-card-owner-notification.actions";

export const dynamic = "force-dynamic";
export const metadata = {title:"Circle Card notifications", robots:{index:false,follow:false}};
export default async function OwnerNotifications({searchParams}:{searchParams:Promise<{sent?:string;result?:string}>}) {
  const {count,token,limited} = await getOwnerNotificationPreview();
  const {sent,result} = await searchParams;
  return <main className="max-w-2xl space-y-5"><header><h1 className="text-3xl font-semibold">Notifications</h1><p className="mt-2 text-slate-300">Send one in-app reminder to verified members whose main published card needs a photo or bio. No email or push notifications.</p></header>
  {sent && /^\d{1,3}$/.test(sent)? <p role="status">In-app reminders sent: {sent}.</p>:null}
  {result==="changed"? <p role="alert">Nothing sent. Review the current audience and try again.</p>:null}
  <section className="space-y-3 rounded-xl border border-white/15 p-5" aria-label="Reminder preview"><h2 className="text-lg font-semibold">{campaignTitle}</h2><p className="text-sm text-cyan-200">From: Circle Card</p><p>{campaignMessage}</p><p className="text-sm text-cyan-200">Button: Edit your card</p></section>
  {limited?<p role="alert">Too many records for a single send. Nothing can be sent from this preview.</p>:<p><strong>{count}</strong> eligible {count===1?"member":"members"} who have not already received this reminder.</p>}
  {!limited && count>0?<form action={sendOwnerPersonalisationCampaignAction} className="space-y-3">
  <input type="hidden" name="audience" value={token}/><label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="confirm" value="yes" required/>Send this reminder to the audience above.</label><button className="min-h-11 rounded-lg bg-cyan-300 px-4 font-semibold text-slate-900">Send in-app reminder</button></form>:null}</main>;
}
