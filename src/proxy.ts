import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAppNativoIOSUA, isAppNativoUA } from "@/lib/app-nativo";

// Áreas de compra que não existem no app das lojas (ver src/lib/app-nativo.ts).
// As telas mandam para um aviso neutro; as APIs de compra respondem 403.
// Exceção: no iPhone, /assinatura abre com a compra pela Apple.
const PAGINAS_DE_COMPRA = ["/assinatura", "/gift", "/mensalidade"];
const APIS_DE_COMPRA = ["/api/billing/checkout", "/api/gift/checkout", "/api/gift/redeem", "/api/tuition/checkout"];

function comecaCom(path: string, prefixos: string[]) {
  return prefixos.some((p) => path === p || path.startsWith(p + "/"));
}

export async function proxy(request: NextRequest) {
  if (isAppNativoUA(request.headers.get("user-agent"))) {
    const path = request.nextUrl.pathname;
    if (comecaCom(path, APIS_DE_COMPRA)) {
      return NextResponse.json({ error: "Indisponível no app." }, { status: 403 });
    }
    const assinaturaApple = path === "/assinatura" && isAppNativoIOSUA(request.headers.get("user-agent"));
    if (comecaCom(path, PAGINAS_DE_COMPRA) && !assinaturaApple) {
      return NextResponse.redirect(new URL("/indisponivel-no-app", request.url));
    }
  }

  let response = NextResponse.next({ request: { headers: request.headers } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        // Os cabeçalhos de cache (no-store) impedem que uma CDN guarde a resposta com o
        // Set-Cookie de um aluno e a entregue a outro.
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    }
  );

  // Garante que o token de sessão seja renovado a cada request server-side
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
