import { PaginaInformativa, CONTATO_WHATSAPP } from "@/components/PaginaInformativa";

export const metadata = { title: "Política de privacidade · +Unblocking" };

// Endereço informado à App Store e à Google Play. Antes de mudar o que o app
// coleta ou com quem compartilha, atualize esta página E os formulários de
// privacidade das lojas ("Privacy Nutrition Label" e "Segurança dos dados"):
// divergência entre os três é motivo de remoção do app.
export default function PrivacidadePage() {
  return (
    <PaginaInformativa titulo="Política de privacidade" atualizadoEm="08/12/2026">
      <p>
        O +Unblocking é o app de prática diária de inglês da Unblocking Minds. Esta política explica quais dados
        usamos, para quê, com quem eles são compartilhados e como você pode pedir acesso, correção ou exclusão, nos
        termos da Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD). Ela vale para o site maisunblocking.com.br e
        para os apps nas lojas.
      </p>

      <h2>Quais dados usamos</h2>
      <ul>
        <li><strong>Conta:</strong> nome, e-mail e senha (guardada só em forma criptografada, nunca em texto).</li>
        <li><strong>Perfil, se você preencher:</strong> foto, bio, cidade, site e nível de inglês.</li>
        <li>
          <strong>Prática:</strong> aulas geradas, suas respostas, textos escritos, relatórios, dificuldades
          recorrentes, sequência de dias, conquistas e pontuação nos jogos.
        </li>
        <li>
          <strong>Voz:</strong> quando você usa o exercício de fala, o áudio gravado é enviado para transcrição e
          avaliação. Guardamos o texto transcrito e a avaliação, não a gravação.
        </li>
        <li>
          <strong>Pagamentos:</strong> valor, data, forma de pagamento e recibo. Os dados do cartão são digitados no
          ambiente da InfinitePay e nunca passam pelos nossos servidores.
        </li>
        <li>
          <strong>Dados técnicos:</strong> cookies essenciais de sessão, que mantêm você logado. Não usamos cookies de
          publicidade, não rastreamos você em outros apps ou sites e não vendemos dados.
        </li>
        <li>
          <strong>No app do celular:</strong> o microfone só é usado quando você toca para gravar no exercício de
          fala. O lembrete diário é agendado no próprio aparelho e não envia nada para nós.
        </li>
      </ul>

      <h2>Para que usamos</h2>
      <ul>
        <li>Criar e manter sua conta e liberar o acesso (execução do contrato).</li>
        <li>Gerar aulas no seu nível, corrigir exercícios e acompanhar sua evolução (execução do contrato).</li>
        <li>Mostrar seu progresso à professora responsável pela sua turma, quando você é aluno da escola.</li>
        <li>Processar pagamentos e enviar recibos e avisos da conta (execução do contrato e obrigação legal).</li>
        <li>Prevenir abuso e manter o serviço seguro (legítimo interesse).</li>
      </ul>

      <h2>Com quem compartilhamos</h2>
      <p>Só com os fornecedores necessários para o app funcionar, cada um limitado ao que precisa:</p>
      <ul>
        <li><strong>Supabase:</strong> banco de dados, login e armazenamento da foto de perfil.</li>
        <li><strong>Vercel:</strong> hospedagem do site e do servidor.</li>
        <li><strong>Anthropic (Claude):</strong> geração das aulas e correção de textos e respostas.</li>
        <li><strong>OpenAI:</strong> transcrição da sua fala e voz da escuta.</li>
        <li><strong>Google Cloud:</strong> voz da escuta, quando ativada (recebe só o texto da aula).</li>
        <li><strong>InfinitePay:</strong> processamento de pagamentos feitos no site.</li>
        <li><strong>Resend:</strong> envio de e-mails da conta.</li>
      </ul>
      <p>
        Alguns desses fornecedores processam dados fora do Brasil, principalmente nos Estados Unidos, com as
        salvaguardas previstas no artigo 33 da LGPD. Também podemos compartilhar dados quando a lei ou uma autoridade
        exigir.
      </p>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Enquanto sua conta existir. Quando você exclui a conta, apagamos perfil, foto, aulas, relatórios, conquistas e
        histórico de pagamentos do app. Registros de consumo de inteligência artificial ficam sem nenhum vínculo com
        você. Comprovantes fiscais podem continuar com o processador de pagamento pelo prazo que a lei exige.
      </p>

      <h2>Crianças e adolescentes</h2>
      <p>
        Alunos menores de 18 anos só usam o +Unblocking com o consentimento de um responsável, que acompanha a
        matrícula. O app não exibe publicidade.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Você pode pedir confirmação de tratamento, acesso, correção, portabilidade, informação sobre compartilhamento,
        revogação de consentimento e exclusão dos seus dados. Para excluir a conta você mesmo, veja{" "}
        <a href="/excluir-conta">como excluir sua conta</a>. Para os demais pedidos, fale com a gente pelo{" "}
        <a href={CONTATO_WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp</a>. Você também pode
        reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
      </p>

      <h2>Segurança</h2>
      <p>
        Todo tráfego usa HTTPS. Chaves de acesso ficam só no servidor, cada aluno só enxerga os próprios dados e o
        acesso ao painel da escola é verificado no servidor a cada pedido.
      </p>

      <h2>Mudanças nesta política</h2>
      <p>Quando algo importante mudar, avisamos no app antes de a mudança valer.</p>
    </PaginaInformativa>
  );
}
