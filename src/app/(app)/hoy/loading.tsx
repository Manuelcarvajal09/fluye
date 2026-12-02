import { Skel, SkelGrid } from "@/components/Loader";

/** Espera de Inicio: misma estructura que la página (lo que sigue, tres datos del día, el camino y la columna lateral). */
export default function Loading() {
  return (
    <Skel>
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8" aria-hidden>
        <div className="flex flex-col gap-5 lg:col-span-7">
          <div className="skel h-56" />
          <SkelGrid n={3} h="h-18" cols="grid-cols-3" />
          <div className="skel h-10 w-40" />
          <div className="skel h-96" />
        </div>
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="skel h-40" />
          <div className="skel h-56" />
        </div>
      </div>
    </Skel>
  );
}
