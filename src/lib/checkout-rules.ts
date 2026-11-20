import { z } from "zod";

export const cashCheckoutSchema = z.object({
  cartId: z.string().regex(/^gid:\/\/shopify\/Cart\/.+\?key=.+$/),
  customer: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(6).max(30),
  note: z.string().trim().max(500),
  pickupAt: z.string().datetime().nullable().optional(),
});

export function validatePickupTime(value: string | null | undefined, now = Date.now()) {
  return value == null || (Number.isFinite(Date.parse(value)) && Date.parse(value) > now);
}

export function canAllocateAdmin(count: number, limit: number) {
  return count < limit;
}

export function validateAdminLimit(limit: number, count: number) {
  return Number.isInteger(limit) && limit >= Math.max(1, count);
}

export function cashOrderState() {
  return { payment_status: "PENDING" as const, fulfillment_status: "UNFULFILLED" as const };
}