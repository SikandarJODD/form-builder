import { defineEnvVars } from "@sveltejs/kit/env";

export const variables = defineEnvVars({
  OPENROUTER_API_KEY: {
    description: "OpenRouter API Key",
  },
});
