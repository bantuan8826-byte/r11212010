import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Banknote, CalendarClock, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { placeCashOrder } from "@/lib/cash-orders.functions";
import { formatPrice } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";

export function CashCheckout({ onComplete, onPlaced }: { onComplete: () => void; onPlaced: () => void }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [preorder, setPreorder] = useState(false);
  const [pickup, setPickup] = useState("");
  const [receipt, setReceipt] = useState<{ order_number: string; total: number; currency: string; pickup_at: string | null } | null>(null);
  const place = useServerFn(placeCashOrder);
  const { cartId, items, isLoading, isSyncing, clearCart } = useCartStore();
  if (receipt) return <div className="space-y-3 py-6 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-primary" /><h2 className="text-xl font-bold">{receipt.pickup_at ? "預購訂單已送出" : "訂單已送出"}</h2><p className="font-semibold">{receipt.order_number}</p><p>{formatPrice(String(receipt.total), receipt.currency)}・到店付現／自取</p>{receipt.pickup_at && <p>取貨時間：{new Date(receipt.pickup_at).toLocaleString("zh-TW", { timeZone: "Asia/Taipei" })}</p>}<p className="text-sm text-muted-foreground">請保存訂單編號，到店取貨時支付現金。</p><Button onClick={onComplete}>繼續逛逛</Button></div>;
  if (!items.length) return null;
  return <div className="space-y-3 pt-3">
    <div className="grid gap-2"><Button variant="outline" className="w-full" onClick={() => { setPreorder(false); setShow(true); }} disabled={isLoading || isSyncing}><Banknote className="h-4 w-4" />到店付現／自取</Button><Button className="w-full" onClick={() => { setPreorder(true); setShow(true); }} disabled={isLoading || isSyncing}><CalendarClock className="h-4 w-4" />預約取貨／預購</Button></div>
    {show && <form className="space-y-2" onSubmit={async (event) => {
      event.preventDefault();
      if (!cartId || busy) return;
      setBusy(true);
      try { const result = await place({ data: { cartId, customer, phone, note, pickupAt: preorder ? new Date(`${pickup}:00+08:00`).toISOString() : null } }); setReceipt(result); onPlaced(); clearCart(); }
      catch (error) { toast.error(error instanceof Error ? error.message : "訂單未送出"); }
      finally { setBusy(false); }
    }}>
      <div><Label htmlFor="pickup-name">取貨人姓名</Label><Input id="pickup-name" required maxLength={100} value={customer} onChange={(e) => setCustomer(e.target.value)} /></div>
      <div><Label htmlFor="pickup-phone">聯絡電話</Label><Input id="pickup-phone" type="tel" required minLength={6} maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
      {preorder && <div><Label htmlFor="pickup-time">取貨日期與時間（台北）</Label><Input id="pickup-time" type="datetime-local" required value={pickup} onChange={(e) => setPickup(e.target.value)} /></div>}
      <div><Label htmlFor="pickup-note">備註（選填）</Label><Input id="pickup-note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></div>
      <Button type="submit" className="w-full" disabled={busy || isLoading || isSyncing}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : preorder ? "送出預購訂單" : "送出現金自取訂單"}</Button>
    </form>}
  </div>;
}