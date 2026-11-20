import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck, Save, UserPlus, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getAdminCapacity, setAdminCapacity } from "@/lib/cash-orders.functions";
import { listStoreAccounts, setStoreAdmin, type StoreAccount } from "@/lib/admin-security.functions";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { EmployeeAccounts } from "@/components/EmployeeAccounts";

export function AdminSecurity() {
  const get = useServerFn(getAdminCapacity);
  const save = useServerFn(setAdminCapacity);
  const list = useServerFn(listStoreAccounts);
  const change = useServerFn(setStoreAdmin);
  const qc = useQueryClient();
  const accounts = useQuery({ queryKey: ["store-accounts"], queryFn: () => list() });
  const [pending, setPending] = useState<StoreAccount | null>(null);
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
      <div className="space-y-3 border-t pt-6">
        <h3 className="font-display text-xl font-bold">管理員權限</h3>
        {accounts.error ? <p className="text-destructive">無法讀取帳號。</p> : !accounts.data ? <p>載入中…</p> : <ul className="divide-y">
          {accounts.data.map((account) => <li key={account.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0"><p className="break-all font-medium">{account.email}</p><p className="text-sm text-muted-foreground">{account.isOwner ? "主要帳號" : account.isAdmin ? "管理員" : "一般帳號"}{!account.confirmed && "・信箱尚未確認"}</p></div>
            {!account.isOwner && <Button variant={account.isAdmin ? "outline" : "default"} size="sm" disabled={busy || (!account.isAdmin && !account.confirmed)} onClick={() => setPending(account)}>
              {account.isAdmin ? <UserMinus className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}{account.isAdmin ? "移除管理員" : "設為管理員"}
            </Button>}
          </li>)}
        </ul>}
      </div>
      <EmployeeAccounts />
      <AlertDialog open={pending !== null} onOpenChange={(open) => { if (!open && !busy) setPending(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>{pending?.isAdmin ? "移除管理員權限？" : "授予管理員權限？"}</AlertDialogTitle><AlertDialogDescription className="break-all">{pending?.email}{pending?.isAdmin ? " 將無法管理商品、內容與訂單。" : " 將可管理商品、內容與訂單，但無法進入安全設定。"}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel disabled={busy}>取消</AlertDialogCancel><Button disabled={busy} onClick={async () => {
            if (!pending) return;
            setBusy(true);
            try {
              await change({ data: { userId: pending.id, grant: !pending.isAdmin } });
              await Promise.all([accounts.refetch(), refetch(), qc.invalidateQueries({ queryKey: ["is-admin"] })]);
              setPending(null); toast.success("管理員權限已更新");
            } catch (error) { toast.error(error instanceof Error ? error.message : "更新失敗"); }
            finally { setBusy(false); }
          }}>確認</Button></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>}
  </section>;
}