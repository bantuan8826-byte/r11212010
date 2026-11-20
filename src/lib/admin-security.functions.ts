import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface StoreAccount {
  id: string;
  email: string;
  confirmed: boolean;
  isAdmin: boolean;
  isOwner: boolean;
}

export const listStoreAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StoreAccount[]> => {
    const { data, error } = await context.supabase.rpc("list_store_accounts");
    if (error) throw new Error("僅主要帳號可管理權限。");
    return (data as unknown as StoreAccount[]).filter((account) => !account.email.endsWith("@staff.huhu.invalid"));
  });

export const setStoreAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), grant: z.boolean() }).parse(input))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("set_store_admin", { target_user_id: data.userId, grant_admin: data.grant });
    if (error) {
      if (error.message.includes("capacity")) throw new Error("管理員名額已滿，請先提高人數上限或移除其他管理員。");
      if (error.message.includes("confirmation")) throw new Error("此帳號尚未完成信箱確認。");
      throw new Error("權限更新失敗；僅主要帳號可管理其他帳號。");
    }
    return { ok: true };
  });