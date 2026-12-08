import { PaginaInformativa } from "@/components/PaginaInformativa";

export const metadata = { title: "+Unblocking" };

// Destino do proxy quando o app das lojas tenta abrir uma área de compra
// (src/lib/app-nativo.ts). O texto é neutro de propósito: a Apple não aceita
// que o app indique outro lugar para pagar.
export default function IndisponivelNoAppPage() {
  return (
    <PaginaInformativa titulo="Indisponível no app">
      <p>Esta área não está disponível no app.</p>
      <p>
        <a href="/">Voltar para o início</a>
      </p>
    </PaginaInformativa>
  );
}
