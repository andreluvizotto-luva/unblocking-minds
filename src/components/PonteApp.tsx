"use client";

import { useEffect } from "react";
import { App } from "@capacitor/app";
import { isAppNativo } from "@/lib/app-nativo";

// Só no app das lojas: quando o aluno toca num link do e-mail (redefinir
// senha, login) e o sistema abre o app em vez do navegador, o Capacitor
// entrega a URL aqui. Como o app mostra o próprio site, basta navegar para o
// mesmo caminho. Só aceita o nosso domínio, para nenhum link de fora virar
// navegação dentro do app.
export function PonteApp() {
  useEffect(() => {
    if (!isAppNativo()) return;
    const ouvinte = App.addListener("appUrlOpen", ({ url }) => {
      try {
        const u = new URL(url);
        if (u.protocol === "https:" && /(^|\.)maisunblocking\.com\.br$/.test(u.hostname)) {
          window.location.href = u.pathname + u.search + u.hash;
        }
      } catch {}
    });
    return () => {
      ouvinte.then((h) => h.remove()).catch(() => {});
    };
  }, []);
  return null;
}
