import { resolve } from "$app/paths";
import { error, redirect } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ params, url }) => {
  const path = (params.path ?? "").replace(/\/$/, "");
  if (path && !/^docs(?:\/(introduction|features|installation|usage))?$/.test(path)) {
    error(404, "Not found");
  }

  const playground = new URL(resolve("/playground"), url).pathname;
  redirect(308, `${playground}${path ? `/${path}` : ""}${url.search}`);
};
