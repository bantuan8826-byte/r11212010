import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/tmp-check")({
  server: {
    handlers: {
      GET: async () => {
        const token = process.env["SHOPIFY_ACCESS_TOKEN"] ?? "";
        const res = await fetch("https://huhu-grocery-corner-76z4f-057zcnty.myshopify.com/admin/api/2026-10/graphql.json", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
          body: JSON.stringify({ query: "{ orders(first:1){ nodes { id email shippingAddress{name} } } products(first:1){nodes{id featuredMedia{preview{image{url}}}}} }" }),
        });
        const j = await res.json();
        return Response.json({ status: res.status, errors: j.errors ?? null, orders: j.data?.orders?.nodes?.length ?? null, products: j.data?.products?.nodes?.length ?? null });
      },
    },
  },
});
