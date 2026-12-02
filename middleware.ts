import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";

/**
 * Rotas públicas (por design):
 *  - landing page "/"
 *  - ranking público "/ranking" + "/api/ranking"
 *  - perfil público "/profile/[nick]"
 *  - webhooks do Clerk
 *
 * Todo o resto (jogo, APIs de jogo, admin) exige login.
 */
const PUBLIC_PATTERNS = [
  /^\/$/,
  /^\/ranking\/?$/,
  /^\/profile(\/|$)/,
  /^\/api\/ranking\/?$/,
  /^\/api\/health\/?$/,
  /^\/sign-in(\/|$)/,
  /^\/sign-up(\/|$)/,
  /^\/api\/webhooks(\/|$)/,
];

/**
 * Matching nativo do pathname: o helper createRouteMatcher foi descontinuado
 * no @clerk/nextjs v7. Cada página/route handler também valida a sessão.
 */
function isPublicRoute(pathname: string): boolean {
  return PUBLIC_PATTERNS.some((pattern) => pattern.test(pathname));
}

const withClerk = clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req.nextUrl.pathname)) {
    await auth.protect();
  }
});

/**
 * A partir do @clerk/nextjs v7 o middleware lança erro quando falta a
 * publishable key. Sem chaves o app segue navegável (banner de aviso no layout
 * + guards de sessão em cada página e route handler).
 */
export default function middleware(req: NextRequest, event: NextFetchEvent) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return NextResponse.next();
  return withClerk(req, event);
}

export const config = {
  matcher: [
    // Ignora arquivos estáticos do Next e assets públicos.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
