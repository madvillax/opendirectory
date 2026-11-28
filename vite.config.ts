import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import { loadServerEnv } from "./env.ts";

export default defineConfig(({ mode }) => {
  loadServerEnv(mode);
  return {
    server: { port: 3000 },
    resolve: { tsconfigPaths: true },
    plugins: [
      tailwindcss(),
      tanstackStart({ srcDirectory: "src" }),
      viteReact(),
      // Production server for Bun: `bun run build` writes .output/server/index.mjs.
      nitro({ preset: "bun" }),
    ],
  };
});
