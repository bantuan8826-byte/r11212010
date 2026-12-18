import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Sparkles, ChefHat, Loader2, ShoppingBasket, ShieldCheck, Play, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/SiteHeader";
import { ProductCard, useAddToCart } from "@/components/ProductCard";
import { fetchProducts, formatPrice, type ShopifyProduct } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";
import hero from "@/assets/hero.jpg";
import introductionPoster from "@/assets/store-introduction.jpg.asset.json";
import { siteContentQuery, DEFAULT_CONTENT, type SiteContent } from "@/lib/site-content";
import { preorderCatalogQuery } from "@/lib/preorder-catalog";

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

function Index() {
  const { data: products = [], isLoading } = useQuery(productsQuery);
  const { data: c = DEFAULT_CONTENT } = useQuery(siteContentQuery);
  const { data: preorderIds = [] } = useQuery(preorderCatalogQuery);

  return (
    <div className="min-h-screen">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <img src={hero} alt="huhu雜貨店的貨架" width={1600} height={912} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-hero-overlay" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-8 md:grid-cols-2 md:gap-12 md:py-24">
          <div className="order-2 min-w-0 md:order-1">
          <p className="mb-3 inline-block rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground">{c.hero.badge}</p>
          <h1 className="font-display text-5xl font-black leading-tight text-hero-foreground md:text-7xl">
            {c.hero.title.split("\n").map((l, i) => <span key={i} className="block">{l}</span>)}
          </h1>
          <p className="mt-4 max-w-md text-lg text-hero-foreground/90">{c.hero.subtitle}</p>
          <Button asChild size="lg" className="mt-8 rounded-full">
            <a href="#products"><ShoppingBasket className="h-5 w-5" />{c.hero.button}</a>
          </Button>
          </div>
          <div className="order-1 min-w-0 md:order-2">
            <p className="mb-3 flex items-center gap-2 text-sm font-bold tracking-widest text-hero-foreground"><Play className="h-4 w-4" aria-hidden="true" />店家介紹影片 · 3:58</p>
            <a
              href="https://hthu-test01.my.canva.site/trang-ch"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="觀看 huhu雜貨店介紹影片（在 Canva 開啟新分頁）"
              className="group block overflow-hidden rounded-2xl border-2 border-accent bg-card shadow-soft transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              <div className="relative aspect-video">
                <img src={introductionPoster.url} alt="huhu雜貨店介紹影片封面" width={1280} height={720} className="h-full w-full object-cover" />
                <span className="absolute inset-0 flex items-center justify-center bg-foreground/10">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft transition-transform group-hover:scale-110"><Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" /></span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0"><h2 className="font-display text-xl font-bold text-card-foreground">認識 huhu雜貨店</h2><p className="mt-1 text-sm text-muted-foreground">點擊觀看完整介紹・在 Canva 開啟</p></div>
                <ExternalLink className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* Products */}
      <section id="products" className="mx-auto max-w-6xl px-4 py-16">
        <SectionTitle kicker={c.sections.productsKicker} title={c.sections.productsTitle} />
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

      {products.length > 0 && <FortuneSection products={products} c={c} />}
      <section className="border-y bg-secondary py-12" id="preorders"><div className="mx-auto max-w-6xl px-4">
        <SectionTitle kicker="提前預訂" title="預購專區" />
        {products.some((p) => preorderIds.includes(p.node.id)) ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">{products.filter((p) => preorderIds.includes(p.node.id)).map((p, i) => <ProductCard key={p.node.id} product={p} index={i} />)}</div> : <p className="text-muted-foreground">預購商品尚未上架。</p>}
        <Button asChild variant="outline" className="mt-6"><a href="#products">選購日常商品</a></Button>
      </div></section>
      {products.length > 0 && <RecipeSection products={products} c={c} />}

      <footer className="border-t bg-secondary py-10 text-center text-sm text-secondary-foreground">
        <p className="font-display text-lg font-bold">{c.footer.name}</p>
        <p className="mt-1 opacity-80">{c.footer.tagline}</p>
        <Button asChild className="mt-5 shadow-soft"><Link to="/admin"><ShieldCheck className="h-5 w-5" />店家後台</Link></Button>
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

function FortuneSection({ products, c }: { products: ShopifyProduct[]; c: SiteContent }) {
  const FORTUNES = c.fortunes;
  const [result, setResult] = useState<{ f: SiteContent["fortunes"][number]; p: ShopifyProduct } | null>(null);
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
          <SectionTitle kicker="創意小遊戲" title={c.sections.fortuneTitle} />
          <p className="text-secondary-foreground/80">{c.sections.fortuneDesc}</p>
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

function RecipeSection({ products, c }: { products: ShopifyProduct[]; c: SiteContent }) {
  const RECIPES = c.recipes;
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
      <SectionTitle kicker="晚餐靈感" title={c.sections.recipeTitle} />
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
