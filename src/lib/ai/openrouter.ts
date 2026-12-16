import { createOpenRouter } from "@openrouter/ai-sdk-provider";

export const defaultModelId = "openrouter/free";

export function openRouterModel(apiKey: string, modelId = defaultModelId) {
  return createOpenRouter({
    apiKey,
    appName: "svelte-form-builder",
    appUrl: "https://forms.bhide.dev",
  }).chat(modelId, {
    provider: { require_parameters: true },
    structuredOutputs: { strict: false },
  });
}
