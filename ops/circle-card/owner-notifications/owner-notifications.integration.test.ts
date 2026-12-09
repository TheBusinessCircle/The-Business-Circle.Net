import { afterAll, describe, expect, it, vi } from "vitest";
const url = new URL(process.env.DATABASE_URL ?? "postgresql://127.0.0.1/disabled");
if (process.env.CC_NOTIFICATION_QA !== "1" || url.hostname !== "127.0.0.1" || url.port !== "55451" || url.pathname !== "/circlecard_notification_qa") {
  throw new Error("Run this test only against the isolated notification QA database.");
}
const actor = vi.hoisted(()=>({id:""}));
vi.mock("server-only",()=>({}));
vi.mock("@/config/runtime-brand",()=>({getRuntimeBrand:()=>({key:"circle-card"})}));
vi.mock("@/lib/session",()=>({requireCircleCardUser:async()=>({user:actor})}));
vi.mock("next/navigation",()=>({notFound:()=>{throw new Error("Not found");}}));
import { prisma } from "@/lib/prisma";
import { campaignType, campaignTitle, campaignMessage } from "@/lib/circle-card/owner-notification-campaign";
import { circleCardNotificationHref, circleCardNotificationTypeLabel } from "@/lib/circle-card/notifications";
import { getOwnerNotificationPreview, sendOwnerPersonalisationCampaign } from "./owner-notification-campaign.service";
afterAll(()=>prisma.$disconnect());

describe("Circle Card notification on a staged database",()=>{
  it("delivers the Circle Card reminder only to an eligible test member with a working editor destination",async()=>{
    const verified=new Date();
    const owner=await prisma.user.create({data:{email:"owner@cc.invalid",emailVerified:verified,circleCardOperatorAccess:{create:{active:true,canViewMembers:true,canManageComplimentaryPro:true}}}});
    const recipient=await prisma.user.create({data:{email:"recipient@cc.invalid",emailVerified:verified}});
    const draft=await prisma.user.create({data:{email:"draft@cc.invalid",emailVerified:verified}});
    const finished=await prisma.user.create({data:{email:"finished@cc.invalid",emailVerified:verified}});
    const suspended=await prisma.user.create({data:{email:"suspended@cc.invalid",emailVerified:verified,suspended:true}});
    const unverified=await prisma.user.create({data:{email:"unverified@cc.invalid"}});
    const card=await prisma.circleCard.create({data:{userId:recipient.id,slug:"qa-recipient",fullName:"QA recipient",isPublished:true}});
    for (const [userId,slug,isPublished,about,businessLogoUrl] of [
      [draft.id,"qa-draft",false,null,null],
      [finished.id,"qa-finished",true,"Test bio","/test-logo.png"],
      [suspended.id,"qa-suspended",true,null,null],
      [unverified.id,"qa-unverified",true,null,null],
    ] as const) await prisma.circleCard.create({data:{userId,slug,fullName:slug,isPublished,about,businessLogoUrl}});
    actor.id=recipient.id;
    await expect(getOwnerNotificationPreview()).rejects.toThrow("Not found");
    actor.id=owner.id;
    const preview=await getOwnerNotificationPreview();
    expect(preview.count).toBe(1);
    expect(await prisma.circleCardNotification.count()).toBe(0);
    await expect(sendOwnerPersonalisationCampaign(preview.token)).resolves.toEqual({status:"sent",count:1});
    const note=await prisma.circleCardNotification.findFirstOrThrow({where:{userId:recipient.id}});
    expect(note).toMatchObject({circleCardId:card.id,entityId:card.id,title:campaignTitle,message:campaignMessage,isRead:false});
    expect(circleCardNotificationTypeLabel(note.type,note.entityType)).toBe("Circle Card");
    expect(circleCardNotificationHref(note.type,note.entityType,note.entityId)).toBe("/app/edit?cardId="+card.id);
    expect(await prisma.circleCardOwnerAudit.count({where:{actorUserId:owner.id,action:"IN_APP_REMINDER_SENT"}})).toBe(1);
    await expect(sendOwnerPersonalisationCampaign(preview.token)).resolves.toEqual({status:"changed"});
    expect(await prisma.circleCardNotification.count({where:{entityType:campaignType}})).toBe(1);
  });
});
