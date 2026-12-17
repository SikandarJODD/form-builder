import { error } from "@sveltejs/kit";
import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { generateForm, generateFormInput } from "#lib/ai/generate-form.server.ts";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async ({ request }) => {
  const input = generateFormInput.safeParse(await request.json().catch(() => null));
  if (!input.success) error(400, "Invalid form generation request.");

  const stream = createUIMessageStream({
    async execute({ writer }) {
      const result = await generateForm(input.data, request.signal, (part) => writer.write(part));
      writer.write({ type: "data-form-result", data: result });
    },
  });
  return createUIMessageStreamResponse({ stream });
};
