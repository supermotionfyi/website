import type { APIRoute } from "astro";
import { localizedSitemap } from "@hmziqrs/brand-core/i18n/routing";
import { BENCHMARKS, PHYSICS, PRIVACY, VERSIONS } from "#src/lib/facts.ts";
import { versions } from "#src/lib/versions.ts";
import site from "#src/site.ts";

export const GET: APIRoute = () =>
  new Response(localizedSitemap([{ path: "/" }, { path: BENCHMARKS.path }, { path: PHYSICS.path }, { path: PRIVACY.path }, ...(versions() ? [{ path: VERSIONS.path }] : [])], ["en"], { url: site.url, baseLocale: "en", basePath: site.basePath, trailingSlash: site.trailingSlash }), { headers: { "content-type": "application/xml; charset=utf-8" } });
