"use client";

import { useEffect } from "react";
import { isAppNativo } from "@/lib/app-nativo";

// Registra o public/sw.js (tela "sem conexão"). Só em produção — em dev um
// worker atrapalha o fast refresh — e fora do app das lojas, que já tem a
// própria tela de erro (mobile/www/index.html).
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || isAppNativo() || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);
  return null;
}
