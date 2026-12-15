import { createOpenRouter } from "@openrouter/ai-sdk-provider";

export const modelName = "openrouter/free";

export function openRouterModel(apiKey: string) {
  return createOpenRouter({
    apiKey,
    appName: "svelte-form-builder",
    appUrl: "https://forms.bhide.dev",
  }).chat(modelName, {
    provider: { require_parameters: true },
    structuredOutputs: { strict: false },
  });
}
