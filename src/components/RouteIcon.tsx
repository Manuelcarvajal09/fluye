import type { ComponentType } from "react";
import { IcoBriefcase, IcoBus, IcoCart, IcoChat, IcoCoffee, IcoFlow, IcoGift, IcoHome, IcoMap, IcoMedic, IcoMicroscope, IcoPeople, IcoPlane, IcoSnow, IcoTv } from "./Icons";

const ICONS: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  gift: IcoGift, snowflake: IcoSnow, plane: IcoPlane, coffee: IcoCoffee, "shopping-cart": IcoCart, cart: IcoCart, home: IcoHome, house: IcoHome,
  "heart-pulse": IcoMedic, stethoscope: IcoMedic, bus: IcoBus, "train-front": IcoBus, briefcase: IcoBriefcase, video: IcoTv, users: IcoPeople, tv: IcoTv,
  "message-circle": IcoChat, cpu: IcoFlow, workflow: IcoFlow, "flask-conical": IcoMicroscope, microscope: IcoMicroscope, leaf: IcoMicroscope,
};

/** Iconos ilustrados por misión (arte de Codex, tandas K y K2), en public/ui/misiones/<id>.webp. */
const ART = new Set(["aeropuerto", "amistades", "biologia", "cafe", "direcciones", "en-casa", "entrevista-biologia", "entrevista-clientes", "entrevista-desarrollo", "entrevista-implementacion", "entrevista-inventarios", "entrevista-marketing", "entrevista-soporte-ti", "entrevistas", "invierno", "medico", "navidad", "reuniones", "robo-y-policia", "series-noticias", "sistemas", "super", "transporte", "urgencias-medicas", "vivienda"]);

/** Icono de una misión: el ilustrado si la misión lo tiene (por su id), si no el dibujado en código por nombre. */
export function RouteIcon({ name, route, size = 20, className = "" }: { name: string; route?: string; size?: number; className?: string }) {
  if (route && ART.has(route)) {
    const px = Math.round(size * 1.3);
    // eslint-disable-next-line @next/next/no-img-element -- icono ilustrado pequeño
    return <img src={`/ui/misiones/${route}.webp`} alt="" width={px} height={px} className={className} aria-hidden />;
  }
  const I = ICONS[name] ?? IcoMap;
  return <I size={Math.round(size * 1.3)} className={className} />;
}
