export const campaignType = "OWNER_CARD_PERSONALISATION_V1";
export const campaignTitle = "Make your Circle Card yours";
export const campaignMessage = "Your card is live! Add a photo or logo, write one line about what you do, or pick a colour that feels like you.";
export const campaignLimit = 250;
export function selectCampaignCards<T extends {userId:string; profileImageUrl:string|null; businessLogoUrl:string|null; about:string|null}>(cards:T[], excluded:ReadonlySet<string>) {
  const seen = new Set(excluded);
  return cards.filter(card=>{
    if(seen.has(card.userId)) return false;
    seen.add(card.userId);
    return !card.about?.trim() || !(card.profileImageUrl?.trim() || card.businessLogoUrl?.trim());
  });
}
