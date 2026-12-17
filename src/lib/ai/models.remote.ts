import { query } from "$app/server";
import { error } from "@sveltejs/kit";
import { z } from "zod";

const catalogUrl =
  "https://openrouter.ai/api/v1/models?sort=pricing-low-to-high&supported_parameters=structured_outputs";
const cacheDuration = 60 * 60 * 1000;
const maxModelsPerProvider = 3;
const museModels = new Set([
  "meta/muse-ember-1.1",
  "meta/muse-glimmer-30b",
  "meta/muse-spark-1.3",
]);

const tokenPrice = z
  .string()
  .trim()
  .min(1)
  .transform(Number)
  .pipe(z.number().nonnegative());
const modelEntry = z.object({
  id: z.string(),
  name: z.string(),
  architecture: z.object({
    input_modalities: z.array(z.string()),
    output_modalities: z.array(z.string()),
  }),
  supported_parameters: z.array(z.string()),
  context_length: z.number().int().positive().nullish(),
  pricing: z.object({ prompt: tokenPrice, completion: tokenPrice }),
});

type CatalogModel = {
  id: string;
  name: string;
  provider: string;
  inputPrice: number;
  outputPrice: number;
  contextLimit?: number;
  supportsReasoning: boolean;
};

let cache: { models: CatalogModel[]; expiresAt: number } | undefined;
let inFlight: Promise<CatalogModel[]> | undefined;

async function fetchModels() {
  const response = await fetch(catalogUrl, {
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error("OpenRouter catalog request failed");
  const { data } = z
    .object({ data: z.array(z.unknown()) })
    .parse(await response.json());
  const models: CatalogModel[] = [];
  const providerCounts = new Map([
    ["anthropic", 0],
    ["liquid", 0],
    ["meta", 0],
    ["nvidia", 0],
  ]);

  for (const entry of data) {
    const parsed = modelEntry.safeParse(entry);
    if (!parsed.success) continue;
    const { id, name, architecture, supported_parameters, context_length, pricing } =
      parsed.data;
    if (
      id.endsWith(":batch") ||
      !architecture.input_modalities.includes("text") ||
      !architecture.output_modalities.includes("text") ||
      !supported_parameters.includes("response_format") ||
      !supported_parameters.includes("structured_outputs")
    )
      continue;

    const [provider, slug] = id.split("/");
    const providerCount = providerCounts.get(provider);
    if (
      !slug ||
      (provider === "meta" && !museModels.has(id)) ||
      (provider === "anthropic" && !slug.startsWith("claude-")) ||
      providerCount === undefined ||
      providerCount >= maxModelsPerProvider
    )
      continue;
    const separator = name.indexOf(": ");
    models.push({
      id,
      name: separator < 0 ? name : name.slice(separator + 2),
      provider: separator < 0 ? provider : name.slice(0, separator),
      inputPrice: pricing.prompt * 1_000_000,
      outputPrice: pricing.completion * 1_000_000,
      contextLimit: context_length ?? undefined,
      supportsReasoning: supported_parameters.includes("reasoning"),
    });
    providerCounts.set(provider, providerCount + 1);
    if (models.length === providerCounts.size * maxModelsPerProvider) break;
  }

  if (models.length === 0)
    throw new Error("OpenRouter catalog returned no compatible models");
  return [
    ...models.filter((model) => museModels.has(model.id)),
    ...models.filter((model) => !museModels.has(model.id)),
  ];
}

export const listModels = query(async () => {
  if (cache && Date.now() < cache.expiresAt) return cache.models;

  inFlight ??= fetchModels()
    .then((models) => {
      cache = { models, expiresAt: Date.now() + cacheDuration };
      return models;
    })
    .finally(() => {
      inFlight = undefined;
    });

  try {
    return await inFlight;
  } catch {
    error(502, "Couldn’t load OpenRouter models.");
  }
});
