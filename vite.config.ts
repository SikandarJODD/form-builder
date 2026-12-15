import { svelteDevtools } from "@sveltejs/vite-devtools-svelte";
import adapter from "@sveltejs/adapter-vercel";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    svelteDevtools(),
    tailwindcss(),
    sveltekit({
      preprocess: vitePreprocess(),
      experimental: { remoteFunctions: true },
      adapter: adapter(),
    }),
  ],
  devtools: { apply: "serve", clientAuth: true },
});
