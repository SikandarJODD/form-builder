import { command } from "$app/server";
import {
  APICallError,
  NoObjectGeneratedError,
  NoOutputGeneratedError,
  Output,
  streamText,
} from "ai";
import { z } from "zod";
import { draftRows, formOutput } from "./form-output";
import { openRouterModel } from "./openrouter";

export const generateForm = command(
  z.object({
    apiKey: z.string().trim().min(1).max(256),
    prompt: z.string().trim().min(1).max(2000),
    draft: draftRows,
  }),
  async ({ apiKey, prompt, draft }) => {
    const abortSignal = AbortSignal.timeout(45_000);
    const model = openRouterModel(apiKey);

    for (let attempt = 0; attempt < 2; attempt++) {
      let streamError: unknown;

      try {
        const result = streamText({
          model,
          output: Output.object({ schema: formOutput }),
          system: [
            "Build an editable form using the response schema. Return JSON only.",
            "Start every form with a short, specific title in an h1 row, then a desc row with one sentence explaining what the form is for. Put both texts in their field's label.",
            "Use one full-width field per row by default. Give each field a kind and a concise label.",
            "Give each input a short, unique id in snake_case, such as full_name or contact_reason. Use meaningful words and preserve existing ids for unchanged fields.",
            "Pair two fields only when they are short and belong together, such as first and last name or start and end date. Keep most rows full width unless the user asks for a denser layout.",
            "Give headings, descriptions, text areas, uploads, and fields with long labels or options their own rows.",
            "Omit optional properties when unused. Include choice labels for select, radio and combobox fields.",
            "If a previous draft is provided, return the complete form with the requested changes.",
            "Return a short plain-text message. For unrelated prompts, return empty rows.",
          ].join(" "),
          prompt: JSON.stringify({ prompt, previousDraft: draft }),
          maxOutputTokens: 6000,
          maxRetries: 0,
          abortSignal,
          onError: ({ error }) => {
            streamError = error;
          },
        });

        const output = await result.output;
        if (streamError) throw streamError;
        return { output };
      } catch (cause) {
        const error = streamError ?? cause;
        if (abortSignal.aborted) {
          return { error: "Generation timed out. Try again.", reason: "timeout" };
        }
        if (APICallError.isInstance(error)) {
          if (error.statusCode === 401 || error.statusCode === 403) {
            return { error: "OpenRouter rejected this key. Check it or use a different key.", reason: "invalid_key", canRetry: false };
          }
          if (error.statusCode === 429) {
            return { error: "OpenRouter’s free models are rate-limited. Try again shortly.", reason: "rate_limit" };
          }
        }
        if (NoObjectGeneratedError.isInstance(error) && error.finishReason === "length") {
          return { error: "The model ran out of space. Try asking for a shorter form.", reason: "output_limit", canRetry: false };
        }
        if (NoObjectGeneratedError.isInstance(error) || NoOutputGeneratedError.isInstance(error)) {
          if (attempt === 0) continue;
          return { error: "The free model couldn’t return a valid form after retrying. Try again.", reason: "invalid_output" };
        }
        break;
      }
    }

    return { error: "Couldn’t generate a form. Try again in a moment.", reason: "generation_error" };
  },
);
