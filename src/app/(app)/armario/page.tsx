import { ShopOrWardrobe, WARDROBE_TABS } from "../tienda/shop-data";

export const metadata = { title: "Armario" };

/** Armario: vestir a tu mascota, cambiar de mascota y el estilo de la app. Lo que se compra con gemas (cofres, vidas) está en /tienda. */
export default async function WardrobePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const t = (await searchParams).tab ?? "";
  const tab = (WARDROBE_TABS as readonly string[]).includes(t) ? (t as (typeof WARDROBE_TABS)[number]) : "armario";
  return <ShopOrWardrobe mode="armario" tab={tab} />;
}
