import { PaginaInformativa, CONTATO_WHATSAPP } from "@/components/PaginaInformativa";

export const metadata = { title: "Excluir sua conta · +Unblocking" };

// A Google Play pede um endereço público, fora do app, que explique como
// excluir a conta e quais dados somem. É este.
export default function ExcluirContaPage() {
  return (
    <PaginaInformativa titulo="Como excluir sua conta do +Unblocking">
      <ol>
        <li>Entre no app ou em <a href="/login">maisunblocking.com.br</a> com seu e-mail e senha.</li>
        <li>Toque em <strong>Perfil</strong> e desça até <strong>Conta</strong>.</li>
        <li>Toque em <strong>Excluir minha conta</strong>, digite EXCLUIR e confirme.</li>
      </ol>
      <p>A exclusão é imediata e não pode ser desfeita.</p>

      <h2>O que é apagado</h2>
      <p>
        Nome, e-mail, senha, foto, perfil, aulas, respostas, textos, relatórios, conquistas, pontuações e histórico de
        pagamentos do app. Registros de consumo de inteligência artificial ficam sem vínculo com você. Comprovantes
        fiscais podem continuar com o processador de pagamento pelo prazo legal.
      </p>

      <h2>Não consegue entrar?</h2>
      <p>
        Peça a exclusão pelo <a href={CONTATO_WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp</a>,
        informando o e-mail da conta. Respondemos em até 15 dias.
      </p>
    </PaginaInformativa>
  );
}
