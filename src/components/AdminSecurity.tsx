import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getAdminCapacity, setAdminCapacity } from "@/lib/cash-orders.functions";

export function AdminSecurity() {
  const get = useServerFn(getAdminCapacity);
  const save = useServerFn(setAdminCapacity);
  const { data, error, refetch } = useQuery({ queryKey: ["admin-capacity"], queryFn: () => get() });
  const [limit, setLimit] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  return <section className="space-y-4 py-6">
    <h2 className="flex items-center gap-2 font-display text-2xl font-bold"><ShieldCheck className="h-6 w-6" />安全設定</h2>
    {error ? <p className="text-destructive">無法讀取設定。</p> : !data ? <p>載入中…</p> : <>
      <p>目前管理員：{data.count} 人／上限 {data.limit} 人</p>
      <p className="max-w-xl text-sm text-destructive">開放名額期間，任何完成信箱確認的新註冊者都會自動取得完整管理權限，包括商品、網站內容及顧客訂單。額滿後不再自動授權。</p>
      <form className="flex max-w-md flex-wrap items-end gap-3" onSubmit={async (event) => {
        event.preventDefault(); setBusy(true);
        try { await save({ data: { limit: limit ?? data.limit } }); await refetch(); toast.success("管理員人數上限已儲存"); }
        catch (error) { toast.error(error instanceof Error ? error.message : "儲存失敗"); }
        finally { setBusy(false); }
      }}>
        <div className="space-y-2"><Label htmlFor="admin-limit">管理員人數上限</Label><Input id="admin-limit" type="number" required min={Math.max(1, data.count)} step={1} value={limit ?? data.limit} onChange={(e) => setLimit(Number(e.target.value))} className="w-36" /></div>
        <Button type="submit" disabled={busy}><Save className="h-4 w-4" />儲存</Button>
      </form>
    </>}
  </section>;
}