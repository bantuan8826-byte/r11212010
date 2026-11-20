import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, Loader2, LogOut, Plus, Printer, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { siteContentQuery, saveSiteContent, type SiteContent } from "@/lib/site-content";
import { checkIsAdmin, listAdminProducts, listOrders, updateAdminProduct, type AdminOrder, type AdminProduct } from "@/lib/admin.functions";
import { formatPrice } from "@/lib/shopify";
import { AdminSecurity } from "@/components/AdminSecurity";
import { listCashOrders, completeCashOrder } from "@/lib/cash-orders.functions";
import { preorderCatalogQuery, savePreorderCatalog } from "@/lib/preorder-catalog";
import { Checkbox } from "@/components/ui/checkbox";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "後台管理｜huhu雜貨店" },
      { name: "description", content: "管理huhu雜貨店的網站內容、商品與訂單。" },
      { property: "og:title", content: "後台管理｜huhu雜貨店" },
      { property: "og:description", content: "huhu雜貨店後台管理。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const check = useServerFn(checkIsAdmin);
  const { data, isLoading } = useQuery({ queryKey: ["is-admin"], queryFn: () => check() });

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  if (isLoading) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="min-h-screen bg-secondary/40">
      <header className="border-b bg-background print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="font-display text-xl font-bold">huhu雜貨店・後台</Link>
          <Button variant="outline" size="sm" onClick={signOut}><LogOut className="h-4 w-4" />登出</Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        {!data?.isAdmin ? (
          <p className="rounded-xl border bg-card p-6 text-center">此帳號沒有管理員權限。</p>
        ) : (
          <Tabs defaultValue="orders">
            <TabsList className="print:hidden">
              <TabsTrigger value="orders">訂單</TabsTrigger>
              <TabsTrigger value="products">商品</TabsTrigger>
              <TabsTrigger value="content">網站內容</TabsTrigger>
              {data.isOwner && <TabsTrigger value="security">安全設定</TabsTrigger>}
            </TabsList>
            <TabsContent value="orders"><OrdersTab /></TabsContent>
            <TabsContent value="products"><ProductsTab /></TabsContent>
            <TabsContent value="content"><ContentTab /></TabsContent>
            {data.isOwner && <TabsContent value="security"><AdminSecurity /></TabsContent>}
          </Tabs>
        )}
      </main>
    </div>
  );
}

/* ---------- Orders ---------- */
const FIN: Record<string, string> = { PAID: "已付款", PENDING: "待付款", REFUNDED: "已退款", PARTIALLY_PAID: "部分付款", AUTHORIZED: "已授權", VOIDED: "已取消" };
const FUL: Record<string, string> = { FULFILLED: "已完成", UNFULFILLED: "未完成", PARTIALLY_FULFILLED: "部分出貨" };

function exportCsv(orders: AdminOrder[]) {
  const head = ["訂單編號", "日期", "顧客", "電子郵件", "電話", "地址", "商品", "金額", "幣別", "付款狀態", "出貨狀態"];
  const rows = orders.map((o) => [
    o.name, new Date(o.createdAt).toLocaleString("zh-TW"), o.customer, o.email, o.phone, o.address,
    o.items.map((i) => `${i.title} x${i.quantity}`).join("; "), o.total, o.currency,
    FIN[o.financial] ?? o.financial, FUL[o.fulfillment] ?? o.fulfillment,
  ]);
  const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `huhu-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function OrdersTab() {
  const fn = useServerFn(listOrders);
  const cashFn = useServerFn(listCashOrders);
  const complete = useServerFn(completeCashOrder);
  const [source, setSource] = useState<"cash" | "online" | "preorder">("cash");
  const [completing, setCompleting] = useState<string | null>(null);
  const { data, isLoading, refetch, isFetching } = useQuery({ queryKey: ["admin-orders"], queryFn: () => fn() });
  const cash = useQuery({ queryKey: ["admin-cash-orders"], queryFn: () => cashFn() });
  const orders: AdminOrder[] = source === "online" ? data?.orders ?? [] : (cash.data ?? []).filter((o) => source === "preorder" ? Boolean(o.pickup_at) : !o.pickup_at).map((o) => ({
    id: o.id, name: o.order_number, createdAt: o.created_at, financial: o.payment_status,
    fulfillment: o.fulfillment_status, total: String(o.total), currency: o.currency,
    customer: o.customer_name, email: "", phone: o.phone, address: `${o.pickup_at ? `預購・取貨：${new Date(o.pickup_at).toLocaleString("zh-TW", { timeZone: "Asia/Taipei" })}` : "到店付現／自取"}${o.note ? `・${o.note}` : ""}`,
    items: o.items as { title: string; quantity: number }[],
  }));
  const loading = source !== "online" ? cash.isLoading : isLoading;
  const orderError = source !== "online" ? cash.error ? "無法讀取現金訂單。" : undefined : data?.error;

  return (
    <section className="mt-4 rounded-2xl border bg-card p-4 print:border-0 print:p-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-black">訂單列表（{orders.length}）</h2>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={() => source !== "online" ? cash.refetch() : refetch()} disabled={isFetching || cash.isFetching}>重新整理</Button>
          <Button variant="outline" size="sm" onClick={() => window.print()} disabled={!orders.length}><Printer className="h-4 w-4" />列印</Button>
          <Button size="sm" onClick={() => exportCsv(orders)} disabled={!orders.length}><Download className="h-4 w-4" />匯出 Excel (CSV)</Button>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2 print:hidden"><Button size="sm" variant={source === "cash" ? "default" : "outline"} onClick={() => setSource("cash")}>到店付現／自取</Button><Button size="sm" variant={source === "preorder" ? "default" : "outline"} onClick={() => setSource("preorder")}>預購訂單</Button><Button size="sm" variant={source === "online" ? "default" : "outline"} onClick={() => setSource("online")}>線上付款</Button></div>
      {loading ? <Loader2 className="mx-auto h-6 w-6 animate-spin" /> : orderError ? (
        <p className="text-destructive">{orderError}</p>
      ) : orders.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">目前還沒有訂單。</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-muted-foreground">
              <tr><th className="p-2">編號</th><th className="p-2">日期</th><th className="p-2">顧客</th><th className="p-2">商品</th><th className="p-2">金額</th><th className="p-2">狀態</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b align-top">
                  <td className="p-2 font-semibold">{o.name}</td>
                  <td className="p-2">{new Date(o.createdAt).toLocaleString("zh-TW")}</td>
                  <td className="p-2">{o.customer}<div className="text-xs text-muted-foreground">{o.email} {o.phone}</div><div className="text-xs text-muted-foreground">{o.address}</div></td>
                  <td className="p-2">{o.items.map((i, k) => <div key={k}>{i.title} × {i.quantity}</div>)}</td>
                  <td className="p-2 font-semibold">{formatPrice(o.total, o.currency)}</td>
                  <td className="p-2">{FIN[o.financial] ?? o.financial}<br /><span className="text-muted-foreground">{FUL[o.fulfillment] ?? o.fulfillment}</span>{source !== "online" && o.financial === "PENDING" && <Button size="sm" variant="outline" className="mt-2 print:hidden" disabled={completing !== null} onClick={async () => {
                    setCompleting(o.id);
                    try { await complete({ data: { id: o.id } }); await cash.refetch(); toast.success("已確認收款與取貨"); }
                    catch { toast.error("更新失敗"); }
                    finally { setCompleting(null); }
                  }}>確認收款／取貨</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/* ---------- Products ---------- */
function ProductsTab() {
  const fn = useServerFn(listAdminProducts);
  const { data = [], isLoading } = useQuery({ queryKey: ["admin-products"], queryFn: () => fn() });
  if (isLoading) return <Loader2 className="mx-auto mt-8 h-6 w-6 animate-spin" />;
  return (
    <section className="mt-4 grid gap-4 md:grid-cols-2">
      {data.map((p) => <ProductEditor key={p.id} product={p} />)}
    </section>
  );
}

function ProductEditor({ product }: { product: AdminProduct }) {
  const save = useServerFn(updateAdminProduct);
  const qc = useQueryClient();
  const [f, setF] = useState(product);
  const [busy, setBusy] = useState(false);
  const catalog = useQuery(preorderCatalogQuery);
  const submit = async () => {
    setBusy(true);
    try {
      await save({ data: { id: f.id, title: f.title, description: f.description, variantId: f.variantId, price: f.price } });
      toast.success(`已更新：${f.title}`);
      qc.invalidateQueries({ queryKey: ["products"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "更新失敗");
    } finally { setBusy(false); }
  };
  return (
    <div className="flex gap-3 rounded-2xl border bg-card p-4">
      {f.image && <img src={f.image} alt={f.title} className="h-20 w-20 flex-shrink-0 rounded-lg object-cover" />}
      <div className="flex-1 space-y-2">
        <Label className="flex items-center gap-2"><Checkbox checked={catalog.data?.includes(f.id) ?? false} disabled={!catalog.data || busy} onCheckedChange={async (checked) => {
          if (!catalog.data) return;
          setBusy(true);
          try { await savePreorderCatalog(checked ? [...catalog.data.filter((id) => id !== f.id), f.id] : catalog.data.filter((id) => id !== f.id)); await qc.invalidateQueries({ queryKey: ["preorder-catalog"] }); toast.success("預購專區已更新"); }
          catch (error) { toast.error(error instanceof Error ? error.message : "儲存失敗"); }
          finally { setBusy(false); }
        }} />預購專區商品</Label>
        <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} aria-label="商品名稱" />
        <Textarea rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} aria-label="商品描述" />
        <div className="flex items-center gap-2">
          <Label className="shrink-0">價格 NT$</Label>
          <Input value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} className="w-28" inputMode="decimal" />
          <Button size="sm" className="ml-auto" onClick={submit} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "儲存"}</Button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Content ---------- */
function ContentTab() {
  const qc = useQueryClient();
  const { data } = useQuery(siteContentQuery);
  const [c, setC] = useState<SiteContent | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data && !c) setC(structuredClone(data)); }, [data, c]);
  if (!c) return <Loader2 className="mx-auto mt-8 h-6 w-6 animate-spin" />;

  const field = (label: string, value: string, on: (v: string) => void, multi = false) => (
    <div className="space-y-1">
      <Label>{label}</Label>
      {multi ? <Textarea rows={2} value={value} onChange={(e) => on(e.target.value)} /> : <Input value={value} onChange={(e) => on(e.target.value)} />}
    </div>
  );

  const submit = async () => {
    setBusy(true);
    try {
      await saveSiteContent(c);
      await qc.invalidateQueries({ queryKey: ["site-content"] });
      toast.success("網站內容已儲存");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "儲存失敗");
    } finally { setBusy(false); }
  };

  return (
    <section className="mt-4 space-y-6">
      <Card title="首頁主視覺">
        {field("小標籤", c.hero.badge, (v) => setC({ ...c, hero: { ...c.hero, badge: v } }))}
        {field("大標題（換行即分行）", c.hero.title, (v) => setC({ ...c, hero: { ...c.hero, title: v } }), true)}
        {field("副標題", c.hero.subtitle, (v) => setC({ ...c, hero: { ...c.hero, subtitle: v } }), true)}
        {field("按鈕文字", c.hero.button, (v) => setC({ ...c, hero: { ...c.hero, button: v } }))}
      </Card>
      <Card title="區塊標題">
        {field("商品區小標", c.sections.productsKicker, (v) => setC({ ...c, sections: { ...c.sections, productsKicker: v } }))}
        {field("商品區標題", c.sections.productsTitle, (v) => setC({ ...c, sections: { ...c.sections, productsTitle: v } }))}
        {field("抽籤區標題", c.sections.fortuneTitle, (v) => setC({ ...c, sections: { ...c.sections, fortuneTitle: v } }))}
        {field("抽籤區說明", c.sections.fortuneDesc, (v) => setC({ ...c, sections: { ...c.sections, fortuneDesc: v } }), true)}
        {field("食譜區標題", c.sections.recipeTitle, (v) => setC({ ...c, sections: { ...c.sections, recipeTitle: v } }))}
        {field("頁尾店名", c.footer.name, (v) => setC({ ...c, footer: { ...c.footer, name: v } }))}
        {field("頁尾標語", c.footer.tagline, (v) => setC({ ...c, footer: { ...c.footer, tagline: v } }))}
      </Card>
      <Card title="購物籤">
        {c.fortunes.map((f, i) => (
          <div key={i} className="flex gap-2">
            <Input className="w-28" value={f.level} onChange={(e) => setC({ ...c, fortunes: c.fortunes.map((x, j) => j === i ? { ...x, level: e.target.value } : x) })} />
            <Input value={f.poem} onChange={(e) => setC({ ...c, fortunes: c.fortunes.map((x, j) => j === i ? { ...x, poem: e.target.value } : x) })} />
            <Button variant="ghost" size="icon" onClick={() => setC({ ...c, fortunes: c.fortunes.filter((_, j) => j !== i) })} aria-label="刪除"><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => setC({ ...c, fortunes: [...c.fortunes, { level: "吉", poem: "" }] })}><Plus className="h-4 w-4" />新增籤詩</Button>
      </Card>
      <Card title="晚餐靈感食譜（食材關鍵字需與商品名稱相符，用逗號分隔）">
        {c.recipes.map((r, i) => {
          const upd = (patch: Partial<typeof r>) => setC({ ...c, recipes: c.recipes.map((x, j) => j === i ? { ...x, ...patch } : x) });
          return (
            <div key={i} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-[4rem_1fr_1fr_1fr_auto]">
              <Input value={r.emoji} onChange={(e) => upd({ emoji: e.target.value })} aria-label="圖示" />
              <Input value={r.name} onChange={(e) => upd({ name: e.target.value })} placeholder="菜名" />
              <Input value={r.desc} onChange={(e) => upd({ desc: e.target.value })} placeholder="描述" />
              <Input value={r.keys.join(",")} onChange={(e) => upd({ keys: e.target.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean) })} placeholder="食材，例如：醬油,雞蛋" />
              <Button variant="ghost" size="icon" onClick={() => setC({ ...c, recipes: c.recipes.filter((_, j) => j !== i) })} aria-label="刪除"><Trash2 className="h-4 w-4" /></Button>
            </div>
          );
        })}
        <Button variant="outline" size="sm" onClick={() => setC({ ...c, recipes: [...c.recipes, { emoji: "🍲", name: "", desc: "", keys: [] }] })}><Plus className="h-4 w-4" />新增食譜</Button>
      </Card>
      <div className="sticky bottom-4 flex justify-end">
        <Button size="lg" className="rounded-full shadow-soft" onClick={submit} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "儲存網站內容"}</Button>
      </div>
    </section>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3 rounded-2xl border bg-card p-5">
      <h3 className="font-display text-lg font-bold">{title}</h3>
      {children}
    </div>
  );
}
