import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));

const nextConfig: NextConfig = {
  outputFileTracingRoot: root,
  turbopack: {
    root,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          // El micrófono solo se usa en este mismo origen; las grabaciones nunca salen del navegador.
          { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
        ],
      },
      // Paquetes de audio: el nombre lleva el hash del contenido, así que nunca cambian.
      { source: "/audio/:file*.bin", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/audio/index.json", headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=604800" }] },
      // Ilustraciones (mascotas, ropa, fondos): sin esto el navegador revalida cada capa en cada visita, y en 3G eso
      // son decenas de idas y vueltas. Un día de caché; el arte corregido llega al día siguiente sin tocar nombres.
      ...["armario", "mascots", "ui", "fondos", "scenes", "mapa", "ligas", "readings", "diario"].map((d) => ({
        source: `/${d}/:path*`,
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }],
      })),
    ];
  },
};

export default nextConfig;
