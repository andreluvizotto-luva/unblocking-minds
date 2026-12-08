import type { MetadataRoute } from "next";

// Manifest do PWA: deixa o site instalável na tela inicial (Android e iOS)
// e é a base do app das lojas (pasta mobile/). As cores são as da marca
// (globals.css: --paper e --teal).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "+Unblocking",
    short_name: "+Unblocking",
    description: "Prática diária de inglês, calibrada ao seu nível, pela Unblocking Minds",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#283758",
    theme_color: "#283758",
    categories: ["education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
