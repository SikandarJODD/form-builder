import { resolve } from "$app/paths";
import { redirect } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ url }) => {
  const playground = new URL(resolve("/playground"), url).pathname;
  redirect(308, `${playground}${url.search}`);
};
