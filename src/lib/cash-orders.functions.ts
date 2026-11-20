import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { storefrontApiRequest } from "@/lib/shopify";
import { cashCheckoutSchema, cashOrderState, validateAdminLimit, validatePickupTime } from "@/lib/checkout-rules";

export const placeCashOrder = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => cashCheckoutSchema.parse(input))
  .handler(async ({ data }) => {
    if (!validatePickupTime(data.pickupAt)) throw new Error("請選擇未來的取貨時間。");
    const response = await storefrontApiRequest(`query CashCart($id: ID!) { cart(id: $id) {
      totalQuantity lines(first: 100) { edges { node { quantity merchandise { ... on ProductVariant {
        id title availableForSale price { amount currencyCode } product { title }
      } } } } }
    } }`, { id: data.cartId });
    type Line = { quantity: number; merchandise: { id: string; title: string; availableForSale: boolean; price: { amount: string; currencyCode: string }; product: { title: string } } };
    const cart = response?.data?.cart as { totalQuantity: number; lines: { edges: { node: Line }[] } } | undefined;
    if (!cart || !cart.totalQuantity || cart.lines.edges.length === 0) throw new Error("購物籃已失效，請重新加入商品。");
    const lines = cart.lines.edges.map(({ node }) => node);
    if (lines.some((line) => !line.merchandise.availableForSale || line.merchandise.price.currencyCode !== "TWD")) throw new Error("部分商品無法購買，請重新整理購物籃。");
    const items = lines.map((line) => ({ title: line.merchandise.product.title, variantId: line.merchandise.id, quantity: line.quantity, price: line.merchandise.price.amount }));
    const total = items.reduce((sum, item) => sum + Math.round(Number(item.price) * 100) * item.quantity, 0) / 100;
    if (!Number.isFinite(total) || total <= 0) throw new Error("商品金額無效。");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("cash_orders").insert({
      cart_id: data.cartId, customer_name: data.customer, phone: data.phone, note: data.note,
      items, total, currency: "TWD", pickup_at: data.pickupAt ?? null, ...cashOrderState(),
    }).select("order_number,total,currency,pickup_at").single();
    if (error?.code === "23505") throw new Error("這個購物籃已送出訂單，請勿重複送出。");
    if (error || !order) throw new Error("訂單未送出，請稍後再試。");
    return order;
  });

export const listCashOrders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: admin } = await context.supabase.rpc("has_store_access", { _user_id: context.userId });
    if (!admin) throw new Error("Forbidden");
    const { data, error } = await context.supabase.from("cash_orders").select("id,order_number,customer_name,phone,note,items,total,currency,payment_status,fulfillment_status,created_at,pickup_at").order("created_at", { ascending: false }).limit(100);
    if (error) throw new Error("無法讀取現金訂單。");
    return data;
  });

export const completeCashOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ context, data }) => {
    const { data: admin } = await context.supabase.rpc("has_store_access", { _user_id: context.userId });
    if (!admin) throw new Error("Forbidden");
    const { error } = await context.supabase.from("cash_orders").update({ payment_status: "PAID", fulfillment_status: "FULFILLED" }).eq("id", data.id);
    if (error) throw new Error("更新失敗。");
    return { ok: true };
  });

export const getAdminCapacity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ limit: number; count: number }> => {
    const { data, error } = await context.supabase.rpc("admin_capacity_status");
    if (error) throw new Error("無法讀取管理員設定。");
    return data as { limit: number; count: number };
  });

export const setAdminCapacity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { limit: number }) => {
    if (!validateAdminLimit(data.limit, 1)) throw new Error("請輸入有效人數。");
    return data;
  })
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("set_admin_capacity", { new_limit: data.limit });
    if (error) throw new Error("儲存失敗：上限不得少於現有管理員人數。");
    return { ok: true };
  });