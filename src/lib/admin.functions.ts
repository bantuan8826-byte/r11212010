import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { SHOPIFY_API_VERSION, SHOPIFY_STORE_PERMANENT_DOMAIN } from "@/lib/shopify";

type Ctx = { supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null }> }; userId: string };

async function assertAdmin(context: Ctx) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!data) throw new Error("Forbidden");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function adminGql(query: string, variables: Record<string, unknown> = {}): Promise<any> {
  const token = process.env["SHOPIFY_ACCESS_TOKEN"];
  if (!token) throw new Error("Missing Shopify token");
  const res = await fetch(`https://${SHOPIFY_STORE_PERMANENT_DOMAIN}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) {
    console.error("Shopify admin error", res.status, JSON.stringify(json.errors ?? json));
    throw new Error("Shopify request failed");
  }
  return json.data;
}

export const checkIsAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { data: isOwner } = await context.supabase.rpc("is_store_owner");
    return { isAdmin: !!data, isOwner: !!isOwner };
  });

export interface AdminProduct { id: string; title: string; description: string; image: string | null; variantId: string; price: string }

export const listAdminProducts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminProduct[]> => {
    await assertAdmin(context as unknown as Ctx);
    const d = await adminGql(`{ products(first: 50, sortKey: TITLE) { nodes {
      id title description featuredMedia { preview { image { url } } }
      variants(first: 1) { nodes { id price } } } } }`);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return d.products.nodes.map((p: any) => ({
      id: p.id, title: p.title, description: p.description,
      image: p.featuredMedia?.preview?.image?.url ?? null,
      variantId: p.variants.nodes[0]?.id ?? "", price: p.variants.nodes[0]?.price ?? "0",
    }));
  });

export const updateAdminProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; title: string; description: string; variantId: string; price: string }) => {
    if (!d.title.trim()) throw new Error("Title required");
    if (!/^\d+(\.\d{1,2})?$/.test(d.price)) throw new Error("Invalid price");
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context as unknown as Ctx);
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const r1 = await adminGql(
      `mutation($p: ProductUpdateInput!) { productUpdate(product: $p) { userErrors { message } } }`,
      { p: { id: data.id, title: data.title, descriptionHtml: `<p>${esc(data.description)}</p>` } },
    );
    const r2 = await adminGql(
      `mutation($pid: ID!, $v: [ProductVariantsBulkInput!]!) { productVariantsBulkUpdate(productId: $pid, variants: $v) { userErrors { message } } }`,
      { pid: data.id, v: [{ id: data.variantId, price: data.price }] },
    );
    const errs = [...r1.productUpdate.userErrors, ...r2.productVariantsBulkUpdate.userErrors];
    if (errs.length) throw new Error(errs.map((e: { message: string }) => e.message).join("; "));
    return { ok: true };
  });

export interface AdminOrder {
  id: string; name: string; createdAt: string; financial: string; fulfillment: string;
  total: string; currency: string; customer: string; email: string; phone: string; address: string;
  items: { title: string; quantity: number }[];
}

export const listOrders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ orders: AdminOrder[]; error?: string }> => {
    await assertAdmin(context as unknown as Ctx);
    try {
      const d = await adminGql(`{ orders(first: 100, sortKey: CREATED_AT, reverse: true) { nodes {
        id name createdAt displayFinancialStatus displayFulfillmentStatus email phone
        totalPriceSet { shopMoney { amount currencyCode } }
        customer { displayName }
        shippingAddress { name address1 address2 city zip phone }
        lineItems(first: 50) { nodes { title quantity } } } } }`);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const orders = d.orders.nodes.map((o: any) => {
        const a = o.shippingAddress;
        return {
          id: o.id, name: o.name, createdAt: o.createdAt,
          financial: o.displayFinancialStatus ?? "", fulfillment: o.displayFulfillmentStatus ?? "",
          total: o.totalPriceSet.shopMoney.amount, currency: o.totalPriceSet.shopMoney.currencyCode,
          customer: a?.name || o.customer?.displayName || "", email: o.email ?? "",
          phone: a?.phone || o.phone || "",
          address: a ? [a.zip, a.city, a.address1, a.address2].filter(Boolean).join(" ") : "",
          items: o.lineItems.nodes,
        };
      });
      return { orders };
    } catch {
      return { orders: [], error: "無法讀取訂單，請稍後再試。" };
    }
  });
