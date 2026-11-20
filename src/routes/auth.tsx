import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginIdentity } from "@/lib/employee-rules";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "管理員登入｜huhu雜貨店" },
      { name: "description", content: "huhu雜貨店後台管理員登入頁面。" },
      { property: "og:title", content: "管理員登入｜huhu雜貨店" },
      { property: "og:description", content: "huhu雜貨店後台管理員登入。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email: loginIdentity(email), password });
        if (error) throw error;
        navigate({ to: "/admin" });
      } else {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth` } });
        if (error) throw error;
        toast.success("註冊成功！請到信箱點擊確認連結後再登入。");
        setMode("in");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "發生錯誤");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border bg-card p-6 shadow-soft">
        <div>
          <Link to="/" className="text-sm text-muted-foreground">← 回到商店</Link>
          <h1 className="mt-2 font-display text-2xl font-black">{mode === "in" ? "店家後台登入" : "建立帳號"}</h1>
          {mode === "up" && <p className="text-sm text-muted-foreground">完成信箱確認後，若管理員名額尚未額滿，將自動取得完整管理權限。</p>}
        </div>
        <div className="space-y-1.5"><Label htmlFor="email">{mode === "in" ? "電子郵件／員工帳號" : "電子郵件"}</Label><Input id="email" type={mode === "in" ? "text" : "email"} autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="pw">密碼</Label><Input id="pw" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <Button type="submit" className="w-full" disabled={busy}>{mode === "in" ? "登入" : "註冊"}</Button>
        <Button variant="ghost" type="button" className="w-full text-sm text-primary" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "還沒有帳號？註冊" : "已有帳號？登入"}
        </Button>
      </form>
    </div>
  );
}
