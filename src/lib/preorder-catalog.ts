import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const preorderCatalogQuery = queryOptions({ queryKey: ["preorder-catalog"], queryFn: async (): Promise<string[]> => {
  const { data, error } = await supabase.from("site_content").select("value").eq("key", "preorder-products").maybeSingle();
  if (error) throw new Error("無法讀取預購商品。");
  return Array.isArray(data?.value) ? data.value.filter((id): id is string => typeof id === "string") : [];
} });
export async function savePreorderCatalog(ids: string[]) {
  const { error } = await supabase.from("site_content").upsert({ key: "preorder-products", value: ids, updated_at: new Date().toISOString() });
  if (error) throw new Error("預購商品設定未儲存。");
}