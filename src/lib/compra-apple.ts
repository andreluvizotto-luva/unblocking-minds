import { registerPlugin, type PluginListenerHandle } from "@capacitor/core";

// Ponte para o plugin nativo CompraApple (mobile/ios/App/App/CapacitorView.swift).
// Só existe no app do iPhone; em qualquer outro lugar as chamadas falham.
export type ProdutoApple = { id: string; titulo: string; descricao: string; preco: string };
export type TransacaoNativa = { jws: string; transacaoId: string };
type ResultadoCompra = { status: "comprado"; jws: string; transacaoId: string } | { status: "cancelado" | "pendente" };

interface CompraApplePlugin {
  produtos(o: { ids: string[] }): Promise<{ produtos: ProdutoApple[] }>;
  comprar(o: { id: string; conta: string }): Promise<ResultadoCompra>;
  finalizar(o: { transacaoId: string }): Promise<void>;
  pendentes(): Promise<{ transacoes: TransacaoNativa[] }>;
  restaurar(): Promise<{ transacoes: TransacaoNativa[] }>;
  addListener(evento: "transacao", f: (t: TransacaoNativa) => void): Promise<PluginListenerHandle>;
}

export const CompraApple = registerPlugin<CompraApplePlugin>("CompraApple");

// Mesmos IDs de src/lib/apple-iap.ts (lá ficam os dias de cada um).
export const IDS_APPLE = [
  "br.com.maisunblocking.app.mensal",
  "br.com.maisunblocking.app.trimestral",
  "br.com.maisunblocking.app.semestral",
];

// Manda a transação ao servidor e, se ele registrou (agora ou antes),
// finaliza na Apple. Devolve o novo fim do acesso, ou lança o erro do servidor.
export async function registrarNoServidor(t: TransacaoNativa): Promise<string | null> {
  const res = await fetch("/api/billing/apple", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jws: t.jws }),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || "Não foi possível confirmar a compra agora.");
  await CompraApple.finalizar({ transacaoId: t.transacaoId }).catch(() => {});
  return d.accessUntil ?? null;
}
