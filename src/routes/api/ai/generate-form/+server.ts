import { error, json } from "@sveltejs/kit";
import { generateForm, generateFormInput } from "#lib/ai/generate-form.server.ts";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async ({ request }) => {
  const input = generateFormInput.safeParse(await request.json().catch(() => null));
  if (!input.success) error(400, "Invalid form generation request.");

  return json(await generateForm(input.data, request.signal));
};
