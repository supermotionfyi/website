import type { APIRoute } from "astro";
import { localizedSitemap } from "@hmziqrs/brand-core/i18n/routing";
import site from "#src/site.ts";

export const GET: APIRoute = () =>
  new Response(localizedSitemap([{ path: "/" }], ["en"], { url: site.url, baseLocale: "en", basePath: site.basePath, trailingSlash: site.trailingSlash }), { headers: { "content-type": "application/xml; charset=utf-8" } });
