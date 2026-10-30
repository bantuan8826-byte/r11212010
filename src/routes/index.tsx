import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Sparkles, ChefHat, Loader2, ShoppingBasket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/SiteHeader";
import { ProductCard, useAddToCart } from "@/components/ProductCard";
import { fetchProducts, formatPrice, type ShopifyProduct } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";
import hero from "@/assets/hero.jpg";

export const productsQuery = queryOptions({ queryKey: ["products"], queryFn: () => fetchProducts(20) });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "huhu雜貨店｜巷口的溫暖柑仔店" },
      { name: "description", content: "huhu雜貨店精選十樣最受歡迎的日常好物：醬油、泡麵、香米、鳳梨酥…線上下單，溫暖到家。" },
      { property: "og:title", content: "huhu雜貨店｜巷口的溫暖柑仔店" },
      { property: "og:description", content: "精選十樣人氣日常好物，還能抽籤、找晚餐靈感。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FORTUNES = [
  { level: "上上籤", poem: "柴米油鹽皆具足，今日廚房福滿屋。" },
  { level: "大吉", poem: "一碗熱湯暖心頭，煩惱隨風都溜走。" },
  { level: "中吉", poem: "甜點一口笑開懷，好運自然跟著來。" },
  { level: "小吉", poem: "平凡日子細細嚐，簡單就是好時光。" },
  { level: "吉", poem: "巷口雜貨常相伴，今天也要好好吃飯。" },
];

const RECIPES = [
  { name: "麻油煎蛋", desc: "冬日暖身，三分鐘上桌。", keys: ["麻油", "雞蛋"], emoji: "🍳" },
  { name: "醬油蛋拌飯", desc: "最懷念的阿嬤味道。", keys: ["醬油", "雞蛋", "香米"], emoji: "🍚" },
  { name: "加蛋牛肉麵", desc: "深夜加班的救贖。", keys: ["泡麵", "雞蛋"], emoji: "🍜" },
  { name: "午後茶點", desc: "烏龍配鳳梨酥，剛剛好。", keys: ["烏龍", "鳳梨酥"], emoji: "🍵" },
];

function Index() {
  const { data: products = [], isLoading } = useQuery(productsQuery);

  return (
    <div className="min-h-screen">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <img src={hero} alt="huhu雜貨店的貨架" width={1600} height={912} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-hero-overlay" />
        <div className="relative mx-auto max-w-6xl px-4 py-24 md:py-36">
          <p className="mb-3 inline-block rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground">巷口的柑仔店・開到你家</p>
          <h1 className="font-display text-5xl font-black leading-tight text-hero-foreground md:text-7xl">
            huhu<br />雜貨店
          </h1>
          <p className="mt-4 max-w-md text-lg text-hero-foreground/90">十樣大家最常買的日常好物，從廚房到零嘴，一次幫你備齊。</p>
          <Button asChild size="lg" className="mt-8 rounded-full">
            <a href="#products"><ShoppingBasket className="h-5 w-5" />開始逛逛</a>
          </Button>
        </div>
      </section>

      {/* Products */}
      <section id="products" className="mx-auto max-w-6xl px-4 py-16">
        <SectionTitle kicker="人氣排行" title="十大熱銷好物" />
        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : products.length === 0 ? (
          <p className="py-20 text-center text-muted-foreground">No products found</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {products.slice(0, 10).map((p, i) => <ProductCard key={p.node.id} product={p} index={i} />)}
          </div>
        )}
      </section>

      {products.length > 0 && <FortuneSection products={products} />}
      {products.length > 0 && <RecipeSection products={products} />}

      <footer className="border-t bg-secondary py-10 text-center text-sm text-secondary-foreground">
        <p className="font-display text-lg font-bold">huhu雜貨店</p>
        <p className="mt-1 opacity-80">每天都要好好吃飯 ・ © 2026</p>
      </footer>
    </div>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="mb-8">
      <p className="text-sm font-bold tracking-widest text-primary">{kicker}</p>
      <h2 className="font-display text-3xl font-black md:text-4xl">{title}</h2>
    </div>
  );
}

function FortuneSection({ products }: { products: ShopifyProduct[] }) {
  const [result, setResult] = useState<{ f: (typeof FORTUNES)[number]; p: ShopifyProduct } | null>(null);
  const [shaking, setShaking] = useState(false);
  const add = useAddToCart();

  const draw = () => {
    setShaking(true);
    setResult(null);
    setTimeout(() => {
      setResult({
        f: FORTUNES[Math.floor(Math.random() * FORTUNES.length)]!,
        p: products[Math.floor(Math.random() * products.length)]!,
      });
      setShaking(false);
    }, 900);
  };

  return (
    <section className="bg-secondary py-16">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 md:grid-cols-2">
        <div>
          <SectionTitle kicker="創意小遊戲" title="今日購物籤" />
          <p className="text-secondary-foreground/80">不知道買什麼？搖一搖籤筒，讓雜貨店之神替你決定今天的幸運好物！</p>
          <Button size="lg" className="mt-6 rounded-full" onClick={draw} disabled={shaking}>
            <Sparkles className="h-5 w-5" />{shaking ? "搖籤中…" : "搖一支籤"}
          </Button>
        </div>
        <div className="flex min-h-72 items-center justify-center">
          {!result ? (
            <div className={`text-8xl ${shaking ? "animate-shake" : ""}`} aria-hidden>🎋</div>
          ) : (
            <div className="fortune-card w-full max-w-sm animate-in fade-in zoom-in-95">
              <p className="font-display text-3xl font-black text-primary">{result.f.level}</p>
              <p className="mt-2 font-display text-lg">{result.f.poem}</p>
              <div className="mt-5 flex items-center gap-3 border-t border-dashed pt-4">
                <img src={result.p.node.images.edges[0]?.node.url} alt={result.p.node.title} className="h-16 w-16 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">幸運好物</p>
                  <p className="truncate font-bold">{result.p.node.title}</p>
                </div>
                <Button size="sm" className="rounded-full" onClick={() => add(result.p)}>帶回家</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function RecipeSection({ products }: { products: ShopifyProduct[] }) {
  const add = useAddToCart();
  const isLoading = useCartStore((s) => s.isLoading);
  const [busy, setBusy] = useState<string | null>(null);

  const recipes = RECIPES.map((r) => ({
    ...r,
    items: r.keys.map((k) => products.find((p) => p.node.title.includes(k))).filter(Boolean) as ShopifyProduct[],
  })).filter((r) => r.items.length > 0);

  const addAll = async (name: string, items: ShopifyProduct[]) => {
    setBusy(name);
    for (const p of items) await add(p);
    setBusy(null);
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <SectionTitle kicker="晚餐靈感" title="今晚煮什麼？" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {recipes.map((r) => {
          const total = r.items.reduce((s, p) => s + parseFloat(p.node.priceRange.minVariantPrice.amount), 0);
          const cur = r.items[0]!.node.priceRange.minVariantPrice.currencyCode;
          return (
            <div key={r.name} className="flex flex-col rounded-2xl border bg-card p-5 shadow-soft">
              <div className="text-4xl">{r.emoji}</div>
              <h3 className="mt-3 font-display text-xl font-bold">{r.name}</h3>
              <p className="text-sm text-muted-foreground">{r.desc}</p>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {r.items.map((p) => (
                  <li key={p.node.id} className="rounded-full bg-muted px-2.5 py-0.5 text-xs">{p.node.title}</li>
                ))}
              </ul>
              <Button variant="outline" className="mt-auto w-full rounded-full" style={{ marginTop: "1.25rem" }} disabled={isLoading || busy !== null} onClick={() => addAll(r.name, r.items)}>
                {busy === r.name ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ChefHat className="h-4 w-4" />一鍵備料 {formatPrice(String(total), cur)}</>}
              </Button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
