import { redirect } from "next/navigation";
import { SHOP_TABS, ShopOrWardrobe, WARDROBE_TABS } from "./shop-data";

export const metadata = { title: "Tienda" };

/** Tienda: cofres, vidas y extras, y el historial de gemas. La ropa y las mascotas están en /armario. */
export default async function ShopPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const t = (await searchParams).tab ?? "";
  // Enlaces viejos (/tienda, /tienda?tab=mascotas…) llevaban al armario.
  if ((WARDROBE_TABS as readonly string[]).includes(t)) redirect(t === "armario" ? "/armario" : `/armario?tab=${t}`);
  const tab = (SHOP_TABS as readonly string[]).includes(t) ? (t as (typeof SHOP_TABS)[number]) : "cofres";
  return <ShopOrWardrobe mode="tienda" tab={tab} />;
}
