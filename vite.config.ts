import { defineConfig, type Plugin } from "vite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { config as loadDotEnv } from "dotenv";

// The `/api` handlers read server-side secrets, which Vite does not expose.
loadDotEnv({ path: [".env.local", ".env"], override: true });
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import { minifyHtml, injectHtml } from "vite-plugin-html";
import { VitePWA } from "vite-plugin-pwa";
import preload from "vite-plugin-preload";
import mkcert from "vite-plugin-mkcert";

/**
 * Runs the `/api` serverless handlers (the ones Vercel deploys) inside the Vite
 * dev server, so `/api/auth/*` and `/api/game/*` work locally without `vercel dev`.
 */
const apiDevServer = (): Plugin => ({
  name: "web2-api-dev",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const url = req.url ?? "";
      if (!url.startsWith("/api/")) return next();

      const pathname = url.split("?")[0];
      const file = resolve(process.cwd(), `.${pathname}.ts`);

      let exists = true;
      try {
        readFileSync(file);
      } catch {
        exists = false;
      }

      if (!exists) return next();

      const chunks: Buffer[] = [];
      req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
      req.on("end", async () => {
        const raw = Buffer.concat(chunks).toString("utf8");
        try {
          (req as any).body = raw ? JSON.parse(raw) : {};
        } catch {
          (req as any).body = {};
        }

        (res as any).status = (code: number) => {
          res.statusCode = code;
          return res;
        };
        (res as any).json = (payload: unknown) => {
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify(payload));
        };

        try {
          const mod = await server.ssrLoadModule(file);
          await mod.default(req, res);
        } catch (error) {
          // eslint-disable-next-line no-console
          console.error("api dev error", error);
          if (!res.writableEnded) {
            res.statusCode = 500;
            res.end(JSON.stringify({ errorCode: "SERVER_ERROR" }));
          }
        }
      });
    });
  },
});

const getPortFromCLI = () => {
  const portIndex = process.argv.findIndex((arg) => arg === "--port");
  if (portIndex !== -1 && process.argv[portIndex + 1]) {
    return Number(process.argv[portIndex + 1]);
  }
  return 3000; // Default port
};

// https://vitejs.dev/config/
export default defineConfig(() => {
  const port = getPortFromCLI();

  return {
    plugins: [
      apiDevServer(),
      react({
        babel: {
          plugins: ["babel-plugin-react-compiler"],
        },
      }),
      preload(),
      tsconfigPaths(),
      minifyHtml(),
      injectHtml({
        // TODO with API environment variables
        injectData: {},
      }),
      ...(port === 443
        ? [
            mkcert({
              hosts: ["https://127.0.0.1"],
            }),
          ]
        : []),
      VitePWA({
        devOptions: {
          enabled: true,
          type: "module",
          navigateFallback: "offline.html",
        },
        srcDir: "src",
        strategies: "injectManifest",
        includeManifestIcons: false,
        includeAssets: [
          "world/*",
          "pwa/**/*",
          "farms/*",
          "offline/*",
          "offline.html",
        ],
        injectManifest: {
          maximumFileSizeToCacheInBytes: 15000000,
          // wasm: the request-token module must be available offline so the
          // PWA can still initialise sessions.
          globPatterns: ["assets/*.{jpg,mp3,svg,gif,png,webp,wasm}"],
          globIgnores: ["**/*.{js,css,html}"],
        },
        filename: "sw.ts",
        manifest: {
          name: "Sunflower Land",
          id: "com.sunflower-land",
          description:
            "🧑‍🌾 Install our app for a more seamless farming experience. Enjoy full-screen action, easy access, and exclusive features!",
          short_name: "Sunflower Land",
          start_url: process.env.VITE_NETWORK === "mainnet" ? "/play/" : "/",
          theme_color: "#303443",
          display: "standalone",
          background_color: "#0099dc",
          orientation: "portrait",
          icons: [
            {
              src: "pwa/icons/pwa-64x64.png",
              sizes: "64x64",
              type: "image/png",
              purpose: "any",
            },
            {
              src: "pwa/icons/pwa-192x192.png",
              sizes: "192x192",
              type: "image/png",
            },
            {
              src: "pwa/icons/pwa-512x512.png",
              sizes: "512x512",
              type: "image/png",
            },
            {
              src: "pwa/icons/pwa-512x512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
          screenshots: [
            {
              src: "pwa/screenshots/1.jpg",
              sizes: "900x1680",
              type: "image/jpg",
              form_factor: "narrow",
            },
            {
              src: "pwa/screenshots/2.jpg",
              sizes: "900x1680",
              type: "image/jpg",
              form_factor: "narrow",
            },
          ],
        },
      }),
    ],
    // Addresses web3 issue
    resolve: {
      alias: {
        process: "process/browser",
        stream: "stream-browserify",
        zlib: "browserify-zlib",
        util: "util",
      },
    },
    css: {
      modules: {},
    },
    // Extra hostnames for the dev server (e.g. this chat's cloud preview), set
    // per process so no environment-specific host is committed.
    server: process.env.VITE_ALLOWED_HOSTS
      ? {
          allowedHosts: process.env.VITE_ALLOWED_HOSTS.split(",")
            .map((host) => host.trim())
            .filter(Boolean),
        }
      : undefined,
    // Firebase config is stored without the VITE_ prefix, so expose it too.
    // Everything else still needs VITE_ to reach the client bundle.
    envPrefix: ["VITE_", "FIREBASE_"],
    base: "./",
    build: {
      chunkSizeWarningLimit: 1000,
      assetsDir: "assets",
      rollupOptions: {
        output: {
          manualChunks: {
            phaser: ["phaser"],
          },
        },
      },
    },
  };
});
