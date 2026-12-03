"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { TRACKED } from "@/lib/study-plan";

const KEY = "fluye:plan-hecho";
const STAY_MS = 45_000;

/**
 * Marca solo los pasos del plan de hoy que no tienen otro registro: tras 45 s en la página del tema del día o en la
 * charla, cuenta como hecho. Se recuerda en el dispositivo para no avisar dos veces el mismo día.
 */
export function PlanTracker() {
  const path = usePathname();
  useEffect(() => {
    const wd = new Date().getDay();
    const day = new Date().toLocaleDateString("en-CA");
    const step = (Object.keys(TRACKED) as (keyof typeof TRACKED)[]).find((k) => TRACKED[k]!(path, wd));
    if (!step) return;
    let seen: string[] = [];
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as { day?: string; done?: string[] };
      seen = v.day === day ? (v.done ?? []) : [];
    } catch {}
    if (seen.includes(step)) return;
    const t = setTimeout(() => {
      void fetch("/api/plan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ step }) })
        .then((r) => {
          if (!r.ok) return;
          try {
            localStorage.setItem(KEY, JSON.stringify({ day, done: [...seen, step] }));
          } catch {}
        })
        .catch(() => {});
    }, STAY_MS);
    return () => clearTimeout(t);
  }, [path]);
  return null;
}
