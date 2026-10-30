import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/SiteHeader";
import { useAddToCart } from "@/components/ProductCard";
import { fetchProductByHandle, formatPrice } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";

export const Route = createFileRoute("/product/$handle")({
  head: () => ({
    meta: [
      { title: "商品介紹｜huhu雜貨店" },
      { name: "description", content: "huhu雜貨店人氣商品詳細介紹與線上購買。" },
      { property: "og:title", content: "商品介紹｜huhu雜貨店" },
      { property: "og:description", content: "huhu雜貨店人氣商品詳細介紹與線上購買。" },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { handle } = Route.useParams();
  const { data: product, isLoading } = useQuery({ queryKey: ["product", handle], queryFn: () => fetchProductByHandle(handle) });
  const [qty, setQty] = useState(1);
  const add = useAddToCart();
  const busy = useCartStore((s) => s.isLoading);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Link to="/" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />回到雜貨店
        </Link>
        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : !product ? (
          <p className="py-20 text-center text-muted-foreground">找不到這個商品</p>
        ) : (
          <div className="grid gap-8 md:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border bg-muted">
              {product.node.images.edges[0] && (
                <img src={product.node.images.edges[0].node.url} alt={product.node.title} className="aspect-square w-full object-cover" />
              )}
            </div>
            <div className="flex flex-col">
              <p className="text-sm font-bold tracking-widest text-primary">{product.node.productType}</p>
              <h1 className="font-display text-3xl font-black md:text-4xl">{product.node.title}</h1>
              <p className="mt-3 font-display text-3xl font-bold text-primary">
                {formatPrice(product.node.priceRange.minVariantPrice.amount, product.node.priceRange.minVariantPrice.currencyCode)}
              </p>
              <p className="mt-4 leading-relaxed text-muted-foreground">{product.node.description}</p>
              <div className="mt-6 flex items-center gap-3">
                <div className="flex items-center gap-1 rounded-full border p-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus className="h-4 w-4" /></Button>
                  <span className="w-8 text-center">{qty}</span>
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => setQty((q) => q + 1)}><Plus className="h-4 w-4" /></Button>
                </div>
                <Button size="lg" className="flex-1 rounded-full" disabled={busy} onClick={() => add(product, qty)}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "放入菜籃"}
                </Button>
              </div>
              <div className="mt-8 rounded-xl border border-dashed p-4">
                <p className="font-bold">顧客評價</p>
                <p className="mt-1 text-sm text-muted-foreground">目前還沒有評價</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
