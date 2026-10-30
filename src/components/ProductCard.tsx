import { Link } from "@tanstack/react-router";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/stores/cartStore";
import { type ShopifyProduct, formatPrice } from "@/lib/shopify";

export function useAddToCart() {
  const addItem = useCartStore((s) => s.addItem);
  return async (product: ShopifyProduct, quantity = 1) => {
    const v = product.node.variants.edges[0]?.node;
    if (!v) return;
    await addItem({
      product,
      variantId: v.id,
      variantTitle: v.title,
      price: v.price,
      quantity,
      selectedOptions: v.selectedOptions || [],
    });
    toast.success(`已放入菜籃：${product.node.title}`, { position: "top-center" });
  };
}

export function ProductCard({ product, index }: { product: ShopifyProduct; index: number }) {
  const isLoading = useCartStore((s) => s.isLoading);
  const add = useAddToCart();
  const p = product.node;
  const img = p.images.edges[0]?.node;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition-transform hover:-translate-y-1">
      <Link to="/product/$handle" params={{ handle: p.handle }} className="relative block aspect-square overflow-hidden bg-muted">
        {img && <img src={img.url} alt={img.altText ?? p.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
        <span className="stamp absolute left-3 top-3">No.{String(index + 1).padStart(2, "0")}</span>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <Link to="/product/$handle" params={{ handle: p.handle }}>
          <h3 className="font-display text-lg font-bold leading-snug">{p.title}</h3>
        </Link>
        <p className="line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          <span className="font-display text-xl font-bold text-primary">
            {formatPrice(p.priceRange.minVariantPrice.amount, p.priceRange.minVariantPrice.currencyCode)}
          </span>
          <Button size="sm" className="rounded-full" disabled={isLoading} onClick={() => add(product)}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Plus className="h-4 w-4" />加入</>}
          </Button>
        </div>
      </div>
    </article>
  );
}
