import { NextResponse, type NextRequest } from "next/server";

/**
 * Rotas públicas (por design):
 *  - landing page "/"
 *  - ranking público "/ranking" + "/api/ranking"
 *  - perfil público "/profile/[nick]"
 *  - login/cadastro e webhook do Blob
 *
 * Todo o resto (jogo, APIs de jogo, admin) exige login. Aqui só verificamos a
 * presença do cookie de sessão; a validação de verdade (sessão no banco, role,
 * banimento) acontece em cada página e route handler via getSessionUser().
 */
const PUBLIC_PATTERNS = [
  /^\/$/,
  /^\/ranking\/?$/,
  /^\/profile(\/|$)/,
  /^\/api\/ranking\/?$/,
  /^\/api\/health\/?$/,
  /^\/sign-in(\/|$)/,
  /^\/sign-up(\/|$)/,
  /^\/api\/auth(\/|$)/,
  /^\/api\/webhooks(\/|$)/,
];

const SESSION_COOKIE = "fishy_session";

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_PATTERNS.some((pattern) => pattern.test(pathname));
}

export default function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isPublicRoute(pathname)) return NextResponse.next();
  if (req.cookies.get(SESSION_COOKIE)?.value) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ ok: false, error: "Você precisa entrar para jogar." }, { status: 401 });
  }

  return NextResponse.redirect(new URL("/sign-in", req.url));
}

export const config = {
  matcher: [
    // Ignora arquivos estáticos do Next e assets públicos.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
