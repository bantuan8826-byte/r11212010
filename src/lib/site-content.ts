import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Fortune { level: string; poem: string }
export interface Recipe { name: string; desc: string; keys: string[]; emoji: string }
export interface SiteContent {
  hero: { badge: string; title: string; subtitle: string; button: string };
  sections: { productsKicker: string; productsTitle: string; fortuneTitle: string; fortuneDesc: string; recipeTitle: string };
  footer: { name: string; tagline: string };
  fortunes: Fortune[];
  recipes: Recipe[];
}

export const DEFAULT_CONTENT: SiteContent = {
  hero: {
    badge: "巷口的柑仔店・開到你家",
    title: "huhu\n雜貨店",
    subtitle: "十樣大家最常買的日常好物，從廚房到零嘴，一次幫你備齊。",
    button: "開始逛逛",
  },
  sections: {
    productsKicker: "人氣排行",
    productsTitle: "十大熱銷好物",
    fortuneTitle: "今日購物籤",
    fortuneDesc: "不知道買什麼？搖一搖籤筒，讓雜貨店之神替你決定今天的幸運好物！",
    recipeTitle: "今晚煮什麼？",
  },
  footer: { name: "huhu雜貨店", tagline: "每天都要好好吃飯 ・ © 2026" },
  fortunes: [
    { level: "上上籤", poem: "柴米油鹽皆具足，今日廚房福滿屋。" },
    { level: "大吉", poem: "一碗熱湯暖心頭，煩惱隨風都溜走。" },
    { level: "中吉", poem: "甜點一口笑開懷，好運自然跟著來。" },
    { level: "小吉", poem: "平凡日子細細嚐，簡單就是好時光。" },
    { level: "吉", poem: "巷口雜貨常相伴，今天也要好好吃飯。" },
  ],
  recipes: [
    { name: "麻油煎蛋", desc: "冬日暖身，三分鐘上桌。", keys: ["麻油", "雞蛋"], emoji: "🍳" },
    { name: "醬油蛋拌飯", desc: "最懷念的阿嬤味道。", keys: ["醬油", "雞蛋", "香米"], emoji: "🍚" },
    { name: "加蛋牛肉麵", desc: "深夜加班的救贖。", keys: ["泡麵", "雞蛋"], emoji: "🍜" },
    { name: "午後茶點", desc: "烏龍配鳳梨酥，剛剛好。", keys: ["烏龍", "鳳梨酥"], emoji: "🍵" },
  ],
};

export function mergeContent(v: Partial<SiteContent> | null | undefined): SiteContent {
  if (!v) return DEFAULT_CONTENT;
  return {
    hero: { ...DEFAULT_CONTENT.hero, ...v.hero },
    sections: { ...DEFAULT_CONTENT.sections, ...v.sections },
    footer: { ...DEFAULT_CONTENT.footer, ...v.footer },
    fortunes: v.fortunes?.length ? v.fortunes : DEFAULT_CONTENT.fortunes,
    recipes: v.recipes?.length ? v.recipes : DEFAULT_CONTENT.recipes,
  };
}

export const siteContentQuery = queryOptions({
  queryKey: ["site-content"],
  queryFn: async () => {
    const { data } = await supabase.from("site_content").select("value").eq("key", "main").maybeSingle();
    return mergeContent(data?.value as Partial<SiteContent> | undefined);
  },
  staleTime: 60_000,
});

export async function saveSiteContent(content: SiteContent) {
  const { error } = await supabase
    .from("site_content")
    .upsert({ key: "main", value: content as never, updated_at: new Date().toISOString() });
  if (error) throw error;
}
