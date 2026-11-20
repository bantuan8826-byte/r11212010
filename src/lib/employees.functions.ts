import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { employeeCredentialsSchema, employeeEmail } from "@/lib/employee-rules";

export const listEmployees = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: owner, error: authError } = await context.supabase.rpc("is_store_owner");
  if (authError || !owner) throw new Error("僅主要帳號可管理員工。");
  const { data, error } = await context.supabase.from("employee_accounts").select("user_id,username,active").order("created_at");
  if (error) throw new Error("無法讀取員工帳號。");
  return data;
});

export const createEmployee = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => employeeCredentialsSchema.parse(input)).handler(async ({ context, data }) => {
    const { data: owner, error: authError } = await context.supabase.rpc("is_store_owner");
    if (authError || !owner) throw new Error("僅主要帳號可建立員工帳號。");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin.auth.admin.createUser({ email: employeeEmail(data.username), password: data.password, email_confirm: true });
    if (result.error || !result.data.user) throw new Error("無法建立帳號；帳號可能已存在，或密碼不符合要求。");
    const userId = result.data.user.id;
    const { error } = await context.supabase.rpc("register_employee", { target_user_id: userId, login_name: data.username });
    if (error) {
      await supabaseAdmin.auth.admin.deleteUser(userId);
      throw new Error("員工帳號未建立，請重新嘗試。");
    }
    return { ok: true };
  });

export const setEmployeeActive = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), active: z.boolean() }).parse(input)).handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("set_employee_active", { target_user_id: data.userId, enabled: data.active });
    if (error) throw new Error("僅主要帳號可變更員工權限。");
    return { ok: true };
  });

export const resetEmployeePassword = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), password: z.string().min(8).max(128) }).parse(input)).handler(async ({ context, data }) => {
    const { data: owner, error: authError } = await context.supabase.rpc("is_store_owner");
    if (authError || !owner) throw new Error("僅主要帳號可重設密碼。");
    const { data: employee, error } = await context.supabase.from("employee_accounts").select("user_id").eq("user_id", data.userId).single();
    if (error || !employee) throw new Error("員工帳號不存在。");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(employee.user_id, { password: data.password });
    if (updateError) throw new Error("密碼重設失敗。");
    return { ok: true };
  });