import { registerPlugin, type PluginListenerHandle } from "@capacitor/core";

// Ponte para o plugin nativo CompraGoogle
// (mobile/android/app/src/main/java/br/com/maisunblocking/app/CompraGooglePlugin.java).
// Só existe no app Android.
export type ProdutoGoogle = { id: string; titulo: string; descricao: string; preco: string; micros: number };
export type CompraNativaGoogle = { token: string; produtoId: string; transacaoId: string };
type ResultadoCompra = ({ status: "comprado" } & CompraNativaGoogle) | { status: "cancelado" | "pendente" };

interface CompraGooglePlugin {
  produtos(o: { ids: string[] }): Promise<{ produtos: ProdutoGoogle[] }>;
  comprar(o: { id: string; conta: string }): Promise<ResultadoCompra>;
  pendentes(): Promise<{ transacoes: CompraNativaGoogle[] }>;
  addListener(evento: "transacao", f: (t: CompraNativaGoogle) => void): Promise<PluginListenerHandle>;
}

export const CompraGoogle = registerPlugin<CompraGooglePlugin>("CompraGoogle");
