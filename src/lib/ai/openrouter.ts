import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { OPENROUTER_API_KEY } from "$app/env/private";

const openrouter = createOpenRouter({
  apiKey: OPENROUTER_API_KEY,
  appName: "svelte-form-builder",
  appUrl: "https://forms.bhide.dev",
});

export const modelName = "openrouter/free";
