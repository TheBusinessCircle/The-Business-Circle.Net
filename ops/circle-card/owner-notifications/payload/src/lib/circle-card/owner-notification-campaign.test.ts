import { describe, expect, it } from "vitest";
import { selectCampaignCards } from "./owner-notification-campaign";
const card=(userId:string,about:string|null=null,profileImageUrl:string|null=null,businessLogoUrl:string|null=null)=>({userId,about,profileImageUrl,businessLogoUrl});
describe("owner personalisation campaign",()=>{
  it("selects once per member and evaluates only the main published card",()=>{
    expect(selectCampaignCards([card("a"),card("a"),card("b","Bio","Photo"),card("b")],new Set())).toEqual([card("a")]);
  });
  it("treats a logo as a photo, trims blank content and excludes previous recipients",()=>{
    expect(selectCampaignCards([card("a","Bio",null,"Logo"),card("b","  ","Photo"),card("c")],new Set(["c"]))).toEqual([card("b","  ","Photo")]);
  });
});
