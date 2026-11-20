import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { UserPlus, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createEmployee, listEmployees, resetEmployeePassword, setEmployeeActive } from "@/lib/employees.functions";

export function EmployeeAccounts() {
  const list = useServerFn(listEmployees);
  const create = useServerFn(createEmployee);
  const reset = useServerFn(resetEmployeePassword);
  const change = useServerFn(setEmployeeActive);
  const employees = useQuery({ queryKey: ["employees"], queryFn: () => list() });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [target, setTarget] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try { await action(); await employees.refetch(); toast.success("員工帳號已更新"); }
    catch (error) { toast.error(error instanceof Error ? error.message : "更新失敗"); }
    finally { setBusy(false); }
  }
  return <div className="space-y-4 border-t pt-6">
    <h3 className="font-display text-xl font-bold">員工帳號</h3>
    <form className="grid max-w-xl gap-3 sm:grid-cols-2" onSubmit={(event) => {
      event.preventDefault(); void run(async () => { await create({ data: { username, password } }); setUsername(""); setPassword(""); });
    }}>
      <div className="space-y-2"><Label htmlFor="staff-username">員工帳號</Label><Input id="staff-username" required minLength={3} maxLength={32} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="off" /></div>
      <div className="space-y-2"><Label htmlFor="staff-password">初始密碼</Label><Input id="staff-password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      <Button disabled={busy} type="submit" className="sm:col-span-2"><UserPlus className="h-4 w-4" />建立員工帳號</Button>
    </form>
    {employees.error ? <p className="text-destructive">無法讀取員工帳號。</p> : <ul className="divide-y">
      {employees.data?.map((employee) => <li key={employee.user_id} className="space-y-3 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="break-all font-medium">{employee.username}<span className="ml-2 text-sm text-muted-foreground">{employee.active ? "使用中" : "已停用"}</span></p>
          <div className="flex gap-2"><Button size="sm" variant="outline" disabled={busy} onClick={() => { setTarget(employee.user_id); setNewPassword(""); }}><KeyRound className="h-4 w-4" />重設密碼</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => void run(() => change({ data: { userId: employee.user_id, active: !employee.active } }))}>{employee.active ? "停用" : "啟用"}</Button></div>
        </div>
        {target === employee.user_id && <form className="flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); void run(async () => { await reset({ data: { userId: employee.user_id, password: newPassword } }); setTarget(null); setNewPassword(""); }); }}><Input aria-label="新密碼" className="w-56" type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" /><Button disabled={busy}>儲存密碼</Button><Button variant="ghost" type="button" onClick={() => { setTarget(null); setNewPassword(""); }}>取消</Button></form>}
      </li>)}
    </ul>}
  </div>;
}