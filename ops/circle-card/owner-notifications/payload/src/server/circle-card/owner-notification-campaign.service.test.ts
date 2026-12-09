import { beforeEach, describe, expect, it, vi } from "vitest";

const f=vi.hoisted(()=>{
  const db={
    user:{findUnique:vi.fn()},
    circleCard:{findMany:vi.fn()},
    circleCardNotification:{findMany:vi.fn(),createMany:vi.fn()},
    circleCardOwnerAudit:{create:vi.fn()},
    $queryRaw:vi.fn(),$executeRaw:vi.fn(),$transaction:vi.fn(),
  };
  return {db, notFound:vi.fn(()=>{throw new Error("Not found");}),brand:vi.fn(()=>({key:"circle-card"}))};
});
vi.mock("server-only",()=>({}));
vi.mock("@/lib/prisma",()=>({prisma:f.db}));
vi.mock("@/lib/session",()=>({requireCircleCardUser:async()=>({user:{id:"owner"}})}));
vi.mock("@/config/runtime-brand",()=>({getRuntimeBrand:f.brand}));
vi.mock("next/navigation",()=>({notFound:f.notFound}));
import { canSendOwnerNotifications,getOwnerNotificationPreview,sendOwnerPersonalisationCampaign } from "./owner-notification-campaign.service";

beforeEach(()=>{
  vi.clearAllMocks();
  vi.stubEnv("CIRCLE_CARD_NOTIFICATION_OPERATORS","");
  f.brand.mockReturnValue({key:"circle-card"});
  f.db.user.findUnique.mockResolvedValue({suspended:false,emailVerified:new Date(),circleCardOperatorAccess:{active:true,canViewMembers:true,canManageComplimentaryPro:true}});
  f.db.circleCard.findMany.mockResolvedValue([{id:"card1",userId:"member1",about:null,profileImageUrl:null,businessLogoUrl:null}]);
  f.db.circleCardNotification.findMany.mockResolvedValue([]);
  f.db.circleCardNotification.createMany.mockResolvedValue({count:1});
  f.db.$transaction.mockImplementation(fn=>fn(f.db));
});

describe("owner reminder permission and delivery",()=>{
  it("denies normal, suspended, and other-app accounts",async()=>{
    f.db.user.findUnique.mockResolvedValue({suspended:false,emailVerified:new Date(),circleCardOperatorAccess:null});
    await expect(getOwnerNotificationPreview()).rejects.toThrow("Not found");
    vi.stubEnv("CIRCLE_CARD_NOTIFICATION_OPERATORS","owner");
    expect(await canSendOwnerNotifications("owner")).toBe(true);
    f.brand.mockReturnValue({key:"bcn"});
    expect(await canSendOwnerNotifications("owner")).toBe(false);
    f.brand.mockReturnValue({key:"circle-card"});
    f.db.user.findUnique.mockResolvedValue({suspended:true,emailVerified:new Date(),circleCardOperatorAccess:null});
    expect(await canSendOwnerNotifications("owner")).toBe(false);
    expect(f.db.circleCardNotification.createMany).not.toHaveBeenCalled();
  });
  it("previews without writing and refuses an audience change",async()=>{
    const {token,count}=await getOwnerNotificationPreview();
    expect(count).toBe(1);
    expect(f.db.circleCardNotification.createMany).not.toHaveBeenCalled();
    f.db.circleCard.findMany.mockResolvedValue([]);
    expect(await sendOwnerPersonalisationCampaign(token)).toEqual({status:"changed"});
    expect(f.db.circleCardNotification.createMany).not.toHaveBeenCalled();
  });
  it("writes exactly one editor-linked reminder and an audit, then excludes the recipient",async()=>{
    const {token}=await getOwnerNotificationPreview();
    expect(await sendOwnerPersonalisationCampaign(token)).toEqual({status:"sent",count:1});
    expect(f.db.circleCardNotification.createMany).toHaveBeenCalledWith({data:[expect.objectContaining({userId:"member1",circleCardId:"card1",entityId:"card1",type:"SYSTEM"})],skipDuplicates:true});
    expect(f.db.circleCardOwnerAudit.create).toHaveBeenCalledWith({data:expect.objectContaining({actorUserId:"owner",action:"IN_APP_REMINDER_SENT",nextState:{count:1}})});
    f.db.circleCardNotification.findMany.mockResolvedValue([{userId:"member1"}]);
    expect(await sendOwnerPersonalisationCampaign(token)).toEqual({status:"changed"});
    expect(f.db.circleCardNotification.createMany).toHaveBeenCalledTimes(1);
  });
});
