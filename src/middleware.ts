import { defineMiddleware } from "astro:middleware";
import { markExternal } from "#src/lib/external.ts";
import site from "#src/site.ts";

export const onRequest = defineMiddleware(async (_, next) => {
  const page = await next();
  if (!page.headers.get("content-type")?.startsWith("text/html")) return page;
  return new Response(markExternal(await page.text(), site.url), page);
});
