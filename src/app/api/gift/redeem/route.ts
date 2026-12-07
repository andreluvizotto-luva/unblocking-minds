import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { normalizarCodigo } from "@/lib/gift";

// Resgate do cartão presente na conta de quem está logado. Não usa
// requireActiveUser de propósito: quem está com o teste ou a assinatura
// vencidos precisa justamente conseguir resgatar. Só a conta desabilitada
// pelo admin é barrada.
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta para resgatar o presente." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const code = normalizarCodigo(body?.code);
  if (!code) return NextResponse.json({ error: "Confira o código: ele tem o formato UNB-XXXX-XXXX." }, { status: 400 });

  const { data: profile } = await supabase.from("profiles").select("is_active, category").eq("id", user.id).single();
  if (profile?.is_active === false) {
    return NextResponse.json({ error: "Sua conta foi desabilitada. Fale com a administração do +Unblocking." }, { status: 403 });
  }
  // Aluno da escola já tem acesso incluso: o código continua valendo para
  // outra pessoa, então nem é consumido.
  if (profile?.category === "unblocking") {
    return NextResponse.json({ error: "Seu acesso já está incluso como aluno Unblocking. Que tal passar o presente para outra pessoa?" }, { status: 400 });
  }

  const { data: until, error } = await supabaseAdmin().rpc("redeem_gift_card", { p_code: code, p_user: user.id });
  if (error) {
    console.error("[gift/redeem] erro:", error.message);
    return NextResponse.json({ error: "Não foi possível resgatar agora. Tente de novo em instantes." }, { status: 500 });
  }
  if (!until) {
    return NextResponse.json({ error: "Este código não é válido ou já foi usado. Confira se digitou certo." }, { status: 400 });
  }
  return NextResponse.json({ ok: true, accessUntil: until });
}
