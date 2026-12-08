import { PaginaInformativa, CONTATO_WHATSAPP } from "@/components/PaginaInformativa";

export const metadata = { title: "Termos de uso · +Unblocking" };

export default function TermosPage() {
  return (
    <PaginaInformativa titulo="Termos de uso" atualizadoEm="08/12/2026">
      <p>
        Estes termos valem para o uso do +Unblocking, o app de prática diária de inglês da Unblocking Minds, no site
        maisunblocking.com.br e nos apps das lojas. Ao criar uma conta você concorda com eles e com a{" "}
        <a href="/privacidade">Política de privacidade</a>.
      </p>

      <h2>A conta</h2>
      <ul>
        <li>A conta é pessoal. Mantenha sua senha em segredo e avise a gente se suspeitar de uso indevido.</li>
        <li>Menores de 18 anos precisam do consentimento de um responsável.</li>
        <li>Você pode excluir sua conta a qualquer momento, em Perfil, Conta, Excluir minha conta.</li>
      </ul>

      <h2>O conteúdo das aulas</h2>
      <p>
        As aulas, correções e relatórios são gerados com apoio de inteligência artificial e revisados pelo método da
        escola. Eles podem conter erros: use-os como prática, não como certificação. O conteúdo é para uso pessoal e
        não pode ser revendido.
      </p>

      <h2>Uso aceitável</h2>
      <p>
        Não use o app para enviar conteúdo ilegal, ofensivo ou que viole direitos de terceiros, nem tente acessar
        dados de outros alunos ou sobrecarregar o serviço. Contas que fizerem isso podem ser suspensas.
      </p>

      <h2>Planos e pagamentos</h2>
      <p>
        Planos, preços, períodos e formas de pagamento são informados no momento da contratação. Não há renovação
        automática. O direito de arrependimento de 7 dias do Código de Defesa do Consumidor vale para contratações
        feitas a distância.
      </p>

      <h2>Disponibilidade</h2>
      <p>
        Trabalhamos para o app estar sempre no ar, mas podem acontecer interrupções para manutenção ou por falha de
        fornecedores. Podemos mudar ou encerrar funções, avisando antes quando a mudança afetar seu acesso.
      </p>

      <h2>Contato</h2>
      <p>
        Dúvidas sobre estes termos: <a href={CONTATO_WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp</a>.
        Estes termos seguem a lei brasileira.
      </p>
    </PaginaInformativa>
  );
}
