import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

/** Renova a sessão e manda para o login quem não entrou. A permissão de verdade está no banco. */
export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });
  const banco = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (novos, cabecalhos) => {
        for (const { name, value } of novos) request.cookies.set(name, value);
        resposta = NextResponse.next({ request });
        for (const { name, value, options } of novos) resposta.cookies.set(name, value, options);
        for (const [nome, valor] of Object.entries(cabecalhos ?? {})) resposta.headers.set(nome, valor);
      },
    },
  });
  const { data, error } = await banco.auth.getClaims();
  // Sem resposta do login, a página decide: ela mostra o erro com Tentar de novo, sem expulsar ninguém.
  const semResposta = error !== null && isAuthRetryableFetchError(error);
  if (!data && !semResposta && request.nextUrl.pathname !== "/entrar") {
    return NextResponse.redirect(new URL("/entrar", request.url));
  }
  return resposta;
}

export const config = {
  matcher: ["/((?!_next/|icon|favicon|brand/|manifest.webmanifest|robots.txt|exemplos/|api/whatsapp|privacidade).*)"],
};
