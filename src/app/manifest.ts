import type { MetadataRoute } from "next";

/** Deixa pôr o Prosa na tela inicial do celular, abrindo sem a barra do navegador. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "prosa. CRM",
    short_name: "prosa.",
    description: "Conversas que movem negócios.",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#0f0f12",
    theme_color: "#0f0f12",
    icons: [
      { src: "/brand/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
