import "server-only";
import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { notFound } from "next/navigation";
import { getRuntimeBrand } from "@/config/runtime-brand";
import { prisma } from "@/lib/prisma";
import { requireCircleCardUser } from "@/lib/session";
import { campaignType, campaignTitle, campaignMessage, campaignLimit, selectCampaignCards } from "@/lib/circle-card/owner-notification-campaign";

type Reader = Pick<Prisma.TransactionClient, "user" | "circleCard" | "circleCardNotification">;
export async function canSendOwnerNotifications(actorId:string, db:Reader = prisma) {
  if(getRuntimeBrand().key !== "circle-card") return false;
  const actor = await db.user.findUnique({where:{id:actorId},select:{suspended:true,emailVerified:true,circleCardOperatorAccess:true}});
  if(!actor || actor.suspended) return false;
  const access = actor.circleCardOperatorAccess;
  const allowedOperators = (process.env.CIRCLE_CARD_NOTIFICATION_OPERATORS ?? "").split(",").map(x=>x.trim());
  // Preserve the existing owner authority; only delegated operators need a verified address.
  return Boolean((access?.active && access.canViewMembers && access.canManageComplimentaryPro) || (actor.emailVerified && allowedOperators.includes(actorId)));
}

async function loadAudience(db:Reader, actorId:string) {
  const [cards, previous] = await Promise.all([
    db.circleCard.findMany({
      where:{isPublished:true,archivedAt:null,user:{suspended:false,emailVerified:{not:null},NOT:{id:actorId},circleCardOperatorAccess:{is:null}}},
      orderBy:[{userId:"asc"},{isDefaultCard:"desc"},{isPrimary:"desc"},{displayOrder:"asc"},{id:"asc"}],
      select:{id:true,userId:true,profileImageUrl:true,businessLogoUrl:true,about:true},
      take:5001
    }),
    db.circleCardNotification.findMany({where:{type:"SYSTEM",entityType:campaignType},select:{userId:true},take:5001})
  ]);
  if(cards.length > 5000 || previous.length > 5000) return {count:0, token:"", cards:[], limited:true};
  const targets = selectCampaignCards(cards,new Set(previous.map(row=>row.userId)));
  const token = createHash("sha256").update(JSON.stringify([campaignType,actorId,targets.map(row=>[row.userId,row.id])])).digest("hex");
  return {count:targets.length, token, cards:targets, limited:targets.length>campaignLimit};
}

export async function getOwnerNotificationPreview() {
  const {user} = await requireCircleCardUser();
  if(!await canSendOwnerNotifications(user.id)) notFound();
  const {count,token,limited} = await loadAudience(prisma,user.id);
  return {count,token,limited};
}

export async function sendOwnerPersonalisationCampaign(token:string) {
  const {user} = await requireCircleCardUser();
  if(!await canSendOwnerNotifications(user.id)) notFound();
  return prisma.$transaction(async tx=>{
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${campaignType}))`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"circle-owner:"+user.id}))`;
    await tx.$queryRaw`SELECT id FROM "User" WHERE id=${user.id} FOR SHARE`;
    if(!await canSendOwnerNotifications(user.id,tx)) return {status:"forbidden" as const};
    const result = await loadAudience(tx,user.id);
    if(result.limited || !result.count || result.token!==token) return {status:"changed" as const};
    const saved = await tx.circleCardNotification.createMany({
      data:result.cards.map(card=>({
        id:"c"+createHash("sha256").update(campaignType+":"+card.userId).digest("hex").slice(0,24),
        userId:card.userId,circleCardId:card.id,type:"SYSTEM",title:campaignTitle,message:campaignMessage,entityType:campaignType,entityId:card.id
      })), skipDuplicates:true
    });
    if(saved.count!==result.count) throw new Error("Campaign audience changed");
    await tx.circleCardOwnerAudit.create({data:{
      actorUserId:user.id,targetUserId:user.id,action:"IN_APP_REMINDER_SENT",reason:campaignTitle,
      previousState:{campaign:campaignType},nextState:{count:saved.count}
    }});
    return {status:"sent" as const,count:saved.count};
  },{isolationLevel:"Serializable"});
}
