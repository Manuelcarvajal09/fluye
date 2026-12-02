import { Skel, SkelGrid, SkelHeader } from "@/components/Loader";

/** Espera de Practicar: buscador, sesión libre, misiones y accesos por habilidad. */
export default function Loading() {
  return (
    <Skel>
      <SkelHeader banner sub={false} />
      <div className="skel h-13 max-w-xl" aria-hidden />
      <div className="skel h-24" aria-hidden />
      <SkelGrid n={2} h="h-52" cols="grid-cols-2 lg:grid-cols-5" />
      <SkelGrid n={6} h="h-28" cols="grid-cols-2 md:grid-cols-3" />
    </Skel>
  );
}
