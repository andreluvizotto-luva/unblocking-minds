import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Exclusão de conta pelo próprio aluno. Apple (diretriz 5.1.1(v)) e Google
// Play (política de dados do usuário) exigem que quem cria conta no app
// consiga apagá-la sem precisar escrever para ninguém.
//
// Apagar o usuário do auth leva junto, por "on delete cascade", perfil,
// aulas, relatórios, dificuldades, conquistas, progresso, jogos, pagamentos,
// e-mails de cobrança e mensalidades (ver supabase/schema.sql). O
// token_usage fica com user_id nulo, de propósito: é custo da operação, não
// dado do aluno. A foto de perfil está no Storage, fora do cascade, então é
// removida aqui antes.
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  // getUser valida o token no servidor; getSession apenas decodificaria o cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta para excluí-la." }, { status: 401 });

  let body: any = null;
  try {
    body = await req.json();
  } catch {}
  // Confirmação digitada: evita exclusão por clique acidental ou por um
  // POST disparado de outro lugar.
  if (body?.confirmacao !== "EXCLUIR") {
    return NextResponse.json({ error: "Digite EXCLUIR para confirmar." }, { status: 400 });
  }

  const admin = supabaseAdmin();
  const { data: profile } = await admin.from("profiles").select("is_admin").eq("id", user.id).single();
  // Mesma guarda do painel: um admin que se apaga pode deixar o painel sem ninguém.
  if (profile?.is_admin) {
    return NextResponse.json(
      { error: "Contas de administração não podem ser excluídas por aqui. Fale com a equipe." },
      { status: 400 }
    );
  }

  const { data: arquivos } = await admin.storage.from("avatars").list(user.id);
  if (arquivos && arquivos.length > 0) {
    await admin.storage.from("avatars").remove(arquivos.map((a) => `${user.id}/${a.name}`));
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    return NextResponse.json({ error: "Não foi possível excluir a conta agora. Tente de novo em instantes." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
