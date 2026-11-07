import { describe, expect, it } from "vitest";
import { canAllocateAdmin, cashOrderState, validateAdminLimit } from "@/lib/checkout-rules";

describe("cash pickup and automatic admin allocation", () => {
  it("cash pickup orders await cash payment and pickup", () => {
    expect(cashOrderState()).toEqual({ payment_status: "PENDING", fulfillment_status: "UNFULFILLED" });
  });
  it("automatically grants admin only while capacity remains", () => {
    expect(canAllocateAdmin(1, 2)).toBe(true);
    expect(canAllocateAdmin(2, 2)).toBe(false);
    expect(canAllocateAdmin(3, 2)).toBe(false);
  });
  it("never allows a capacity below existing administrators", () => {
    expect(validateAdminLimit(1, 2)).toBe(false);
    expect(validateAdminLimit(2, 2)).toBe(true);
    expect(validateAdminLimit(0, 0)).toBe(false);
  });
});