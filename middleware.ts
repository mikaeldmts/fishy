import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

/**
 * Rotas públicas (por design):
 *  - landing page "/"
 *  - ranking público "/ranking" + "/api/ranking"
 *  - perfil público "/profile/[nick]"
 *  - webhooks do Clerk
 *
 * Todo o resto (jogo, APIs de jogo, admin) exige login.
 */
const isPublicRoute = createRouteMatcher([
  "/",
  "/ranking",
  "/profile(.*)",
  "/api/ranking",
  "/api/health",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/webhooks(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Ignora arquivos estáticos do Next e assets públicos.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
