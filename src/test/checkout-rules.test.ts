import { describe, expect, it } from "vitest";
import { canAllocateAdmin, cashOrderState, validateAdminLimit, cashCheckoutSchema, validatePickupTime } from "@/lib/checkout-rules";

describe("cash pickup and automatic admin allocation", () => {
  it("scheduled preorders retain customer notes and pickup time", () => {
    const data = cashCheckoutSchema.parse({ cartId: "gid://shopify/Cart/test?key=test", customer: "Customer", phone: "0912345678", note: "Please pack separately", pickupAt: "2026-11-25T05:00:00.000Z" });
    expect(data.note).toBe("Please pack separately");
    expect(data.pickupAt).toBe("2026-11-25T05:00:00.000Z");
  });
  it("requires future times for scheduled pickups", () => {
    const now = Date.parse("2026-11-20T05:00:00Z");
    expect(validatePickupTime("2026-11-21T05:00:00Z", now)).toBe(true);
    expect(validatePickupTime("2026-11-19T05:00:00Z", now)).toBe(false);
    expect(validatePickupTime(null, now)).toBe(true);
  });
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