import { CompraApple, IDS_APPLE, registrarNoServidor as registrarApple, type TransacaoNativa } from "./compra-apple";
import { CompraGoogle, type CompraNativaGoogle } from "./compra-google";
import { isAppNativoIOS } from "./app-nativo";

// Uma interface só para a tela de planos (AssinaturaNaLoja.tsx), escondendo
// se a compra é pela Apple (iPhone) ou pela Google Play (Android). Os IDs dos
// produtos são os mesmos nas duas lojas; os dias de cada um quem decide é o
// servidor (apple-iap.ts / google-play.ts).
export const IDS_PLANOS = IDS_APPLE;

export type ProdutoLoja = { id: string; titulo: string; descricao: string; preco: string };
export type ResultadoLoja = { status: "comprado" | "cancelado" | "pendente"; transacao?: unknown };

export interface Loja {
  nome: string;
  produtos(): Promise<ProdutoLoja[]>;
  comprar(id: string, conta: string): Promise<ResultadoLoja>;
  pendentes(): Promise<unknown[]>;
  restaurar(): Promise<unknown[]>;
  ouvir(f: (t: unknown) => void): () => void;
  // Manda ao servidor; devolve o novo fim do acesso ou lança o erro dele.
  registrar(t: unknown): Promise<string | null>;
}

function ouvinte(promessa: Promise<{ remove: () => Promise<void> }>) {
  return () => {
    promessa.then((h) => h.remove()).catch(() => {});
  };
}

const apple: Loja = {
  nome: "Apple",
  produtos: () => CompraApple.produtos({ ids: IDS_PLANOS }).then((r) => r.produtos),
  async comprar(id, conta) {
    const r = await CompraApple.comprar({ id, conta });
    return r.status === "comprado" ? { status: "comprado", transacao: { jws: r.jws, transacaoId: r.transacaoId } } : { status: r.status };
  },
  pendentes: () => CompraApple.pendentes().then((r) => r.transacoes),
  restaurar: () => CompraApple.restaurar().then((r) => r.transacoes),
  ouvir: (f) => ouvinte(CompraApple.addListener("transacao", f)),
  registrar: (t) => registrarApple(t as TransacaoNativa),
};

// Preço que a Google mostrou, por produto, só para o histórico de pagamentos.
const microsPorProduto = new Map<string, number>();

const google: Loja = {
  nome: "Google Play",
  async produtos() {
    const r = await CompraGoogle.produtos({ ids: IDS_PLANOS });
    r.produtos.forEach((p) => microsPorProduto.set(p.id, p.micros));
    return r.produtos;
  },
  async comprar(id, conta) {
    const r = await CompraGoogle.comprar({ id, conta });
    if (r.status !== "comprado") return { status: r.status };
    return { status: "comprado", transacao: { token: r.token, produtoId: r.produtoId, transacaoId: r.transacaoId } };
  },
  pendentes: () => CompraGoogle.pendentes().then((r) => r.transacoes),
  // Na Google os planos são consumidos ao registrar; o que sobra para
  // "restaurar" são justamente as compras ainda não consumidas.
  restaurar: () => CompraGoogle.pendentes().then((r) => r.transacoes),
  ouvir: (f) => ouvinte(CompraGoogle.addListener("transacao", f)),
  async registrar(t) {
    const c = t as CompraNativaGoogle;
    const res = await fetch("/api/billing/google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ produtoId: c.produtoId, token: c.token, micros: microsPorProduto.get(c.produtoId) }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "Não foi possível confirmar a compra agora.");
    return d.accessUntil ?? null;
  },
};

export function lojaAtual(): Loja {
  return isAppNativoIOS() ? apple : google;
}
