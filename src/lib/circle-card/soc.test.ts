import { describe, expect, it } from "vitest";
import { canReadTotals, socCampaign } from "./soc";

describe("Circle Card campaign reporting", () => {
  it("accepts only named channels", () => {
    for (const value of ["live", "video", "bio", "partner"]) expect(socCampaign(value)).toBe(value);
    for (const value of [null, "", "live\n", "customer@example.org", "other"]) expect(socCampaign(value)).toBeNull();
  });
  it("requires a configured, matching token", () => {
    const token = "x".repeat(40);
    expect(canReadTotals("Bearer " + token, undefined)).toBe(false);
    expect(canReadTotals(null, token)).toBe(false);
    expect(canReadTotals("Bearer " + token, token)).toBe(true);
    expect(canReadTotals("Bearer " + "y".repeat(40), token)).toBe(false);
    expect(canReadTotals("Bearer short", "short")).toBe(false);
  });
});
