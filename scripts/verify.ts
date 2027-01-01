import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import installers from "../src/data/installers.json" with { type: "json" };
import ported from "../src/data/ported-demos.json" with { type: "json" };
import { leaves } from "../src/lib/leaves.ts";
import site from "../src/site.ts";
import { splitHeadings } from "./split-heading.ts";

type Page = {
  file: string;
  title: string;
  metas: Map<string, string>;
  canonical: string | undefined;
  film: string | undefined;
  refs: string[];
  away: Map<string, string>[];
  own: Map<string, string>[];
  ids: Set<string>;
  inline: string[];
  data: string[];
  headings: number;
  noAlt: number;
  words: string;
};

const MIB = 1024 * 1024;
const CLOUDFLARE_FILE_LIMIT_MIB = 25;
const VERSIONS = "src/data/versions";
const SHARE_IMAGE = { width: 1200, height: 630 };
const HEAD_TAGS = ["og:title", "og:description", "og:url", "og:image:alt", "twitter:card", "twitter:image", "theme-color"];
const TEXT_FILE = /\.(?:html|css|js|json|xml|txt|svg|webmanifest|ts|tsx|astro|md|toml|sh|ps1)$|_headers$|\.gitignore$/;
const UNFINISHED = /lorem ipsum|\bTODO\b|\bFIXME\b|\bTBD\b|coming soon/i;
const PRIVATE = [/\/Users\/[\w.-]+/, /\/home\/[\w.-]+\//, /[A-Z]:\\Users\\/, /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.(?:com|org|net|dev|io|fyi|me|co)\b/i];

const root = join(import.meta.dirname, "..");
const dist = resolve(root, process.argv[2] ?? "dist");
const problems: string[] = [];
const fail = (where: string, what: string) => problems.push(where + ": " + what);
const mib = (bytes: number) => (bytes / MIB).toFixed(1) + " MiB";
const attributes = (tag: string) => new Map([...tag.matchAll(/\s([\w:-]+)(?:="([^"]*)")?/g)].map((m) => [m[1] ?? "", (m[2] ?? "").replaceAll("&amp;", "&")]));
const tags = (html: string, name: string) => [...html.matchAll(new RegExp("<" + name + "(?=[\\s>])(?:\"[^\"]*\"|[^\">])*>", "g"))].map((m) => attributes(m[0]));

function read(file: string): Page {
  const html = readFileSync(join(dist, file), "utf8");
  const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].map((m) => ({ on: attributes("<script" + m[1]), body: m[2] ?? "" }));
  const markup = html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, "");
  const all = [...html.matchAll(/<[a-z][\w-]*(?=[\s>])(?:"[^"]*"|[^">])*>/g)].map((m) => attributes(m[0]));
  return {
    file,
    title: html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "",
    metas: new Map(tags(html, "meta").map((m) => [m.get("property") ?? m.get("name") ?? "", m.get("content") ?? ""])),
    canonical: tags(html, "link").find((l) => l.get("rel") === "canonical")?.get("href"),
    film: tags(html, "video")[0]?.get("src"),
    refs: all.flatMap((a) => [a.get("href"), a.get("src"), a.get("poster"), ...(a.get("srcset")?.split(",").map((s) => s.trim().split(" ")[0]) ?? [])]).filter((v) => v !== undefined),
    away: tags(markup, "a").filter((a) => /^(?:https?:|\/)/.test(a.get("href") ?? "") && !a.has("download") && leaves(a.get("href") ?? "", site.url)),
    own: tags(markup, "a").filter((a) => /^(?:https?:|\/|#)/.test(a.get("href") ?? "") && !leaves(a.get("href") ?? "", site.url)),
    ids: new Set(all.map((a) => a.get("id") ?? "").filter(Boolean)),
    inline: scripts.filter((s) => !s.on.has("src") && !["application/json", "application/ld+json"].includes(s.on.get("type") ?? "")).map((s) => s.body),
    data: scripts.filter((s) => s.on.get("type") === "application/ld+json").map((s) => s.body),
    headings: tags(markup, "h1").length,
    noAlt: tags(markup, "img").filter((i) => !i.has("alt")).length,
    words: markup.replace(/<[^>]*>/g, " "),
  };
}

function target(path: string) {
  const clean = decodeURIComponent(path);
  return clean.endsWith("/") ? clean + "index.html" : clean;
}

function checkRef(from: string, ref: string, pages: Page[]) {
  if (/^(?:data:|blob:)/.test(ref)) return;
  const base = new URL(from === "404.html" ? "/404/" : "/" + from.replace(/index\.html$/, ""), site.url), url = new URL(ref, base);
  if (url.protocol === "http:") fail(from, "links to plain http: " + ref);
  if (url.origin !== site.url) return;
  const file = target(url.pathname).slice(1);
  const page = ref.startsWith("#") ? from : file;
  if (!ref.startsWith("#") && !existsSync(join(dist, file))) fail(from, "nothing is built for " + ref);
  else if (url.hash && !pages.find((p) => p.file === page)?.ids.has(url.hash.slice(1))) fail(from, "no element has the id in " + ref);
}

function checkShareImage(page: Page) {
  const src = page.metas.get("og:image") ?? "", file = join(dist, src.replace(site.url, ""));
  if (!src.startsWith(site.url + "/") || !existsSync(file)) {
    fail(page.file, "og:image needs to be a built file on " + site.url + ", and is " + (src || "missing"));
    return;
  }
  const png = readFileSync(file), width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  if (width !== SHARE_IMAGE.width || height !== SHARE_IMAGE.height) fail(page.file, "og:image is " + width + "x" + height + ", not 1200x630");
}

function checkHead({ file, title, metas, canonical, data }: Page, pages: Page[]) {
  const about = metas.get("description") ?? "", hidden = metas.get("robots")?.includes("noindex");
  if (!title) fail(file, "no title");
  if (pages.some((p) => p.file !== file && p.title === title)) fail(file, "shares its title with another page");
  if (!about || about.length > 160) fail(file, "the description needs 1 to 160 characters and has " + about.length);
  if (!hidden && canonical !== site.url + "/" + file.replace(/index\.html$/, "")) fail(file, "wrong canonical URL: " + canonical);
  for (const name of HEAD_TAGS) if (!metas.get(name)) fail(file, "no " + name);
  for (const json of data) JSON.parse(json);
}

function checkBody({ file, away, own, headings, noAlt, words, inline, refs }: Page, pages: Page[], csp: string) {
  const unfinished = words.match(UNFINISHED);
  if (headings !== 1) fail(file, "has " + headings + " h1 elements");
  if (noAlt > 0) fail(file, noAlt + " images have no alt text");
  if (unfinished) fail(file, "unfinished text: " + unfinished[0]);
  for (const body of inline) {
    const hash = "'sha256-" + createHash("sha256").update(body).digest("base64") + "'";
    if (!csp.includes(hash)) fail("public/_headers", "script-src would block an inline script in " + file + ". Add " + hash);
  }
  for (const ref of refs) checkRef(file, ref, pages);
  for (const link of away) if (link.get("target") !== "_blank" || !link.get("rel")?.includes("noopener")) fail(file, "a link to another site or a file opens in the same tab: " + link.get("href"));
  for (const link of own) if (link.has("target")) fail(file, "one of our own pages opens in a new tab: " + link.get("href"));
}

function checkOwnFilm(src: string) {
  const { size } = statSync(join(dist, src));
  if (size > CLOUDFLARE_FILE_LIMIT_MIB * MIB) fail("film", "the file is " + mib(size) + " and Cloudflare takes at most " + CLOUDFLARE_FILE_LIMIT_MIB + " MiB per file");
  fail("film", "it is served from this site, and Workers static assets do not answer range requests, so Safari may not play it. Host it on R2 and put its URL in src/film/url.ts");
}

async function checkHostedFilm(src: string, csp: string) {
  const { origin } = new URL(src), media = csp.match(/media-src ([^;]*)/)?.[1] ?? "";
  if (!media.split(" ").includes(origin)) fail("public/_headers", "media-src would block the film. Add " + origin);
  try {
    const { status, headers, body } = await fetch(src, { headers: { range: "bytes=0-1" } });
    await body?.cancel();
    if (status !== 206) fail("film", src + " answered a range request with " + status + ", not 206");
    if (headers.get("content-type") !== "video/mp4") fail("film", src + " is served as " + headers.get("content-type") + ", not video/mp4");
  } catch {
    fail("film", "cannot reach " + src);
  }
}

function checkInstaller(name: string, sha256: string) {
  const path = join(dist, name);
  if (!existsSync(path)) {
    fail(name, "is not built");
    return;
  }
  const found = createHash("sha256").update(readFileSync(path)).digest("hex");
  if (found !== sha256) fail(name, "is not the copy from " + installers.tag + ". Run bun run installers, and never edit it by hand");
}

function checkVersion(name: string) {
  const { version, draft } = JSON.parse(readFileSync(join(root, VERSIONS, name + ".json"), "utf8")) as { version: string; draft?: boolean };
  const page = pages.find(({ file }) => file === "benchmarks/versions/index.html"), id = "release-" + version.replaceAll(/[^a-z0-9]+/gi, "-");
  if (page && draft && page.ids.has(id)) fail(page.file, "shows " + name + ".json, which is a draft");
  if (page && !draft && !page.ids.has(id)) fail(page.file, "does not show " + name + ".json");
}

function checkPrivate(name: string, path: string) {
  if (!TEXT_FILE.test(name)) return;
  const text = readFileSync(path, "utf8");
  for (const pattern of PRIVATE) {
    const found = text.match(pattern);
    if (found) fail(name, "looks private: " + found[0]);
  }
}

const git = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8" }).trim().split("\n");
for (const name of git) if (existsSync(join(root, name))) checkPrivate(name, join(root, name));

const files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => relative(dist, join(f.parentPath, f.name)));
const pages = files.filter((f) => f.endsWith(".html")).map(read);
const csp = readFileSync(join(dist, "_headers"), "utf8").match(/Content-Security-Policy: (.*)/)?.[1] ?? "";
const film = pages.find((p) => p.file === "index.html")?.film;

for (const file of files) {
  const { size } = statSync(join(dist, file));
  if (size > CLOUDFLARE_FILE_LIMIT_MIB * MIB && "/" + file !== film) fail(file, "is " + mib(size) + " and Cloudflare takes at most " + CLOUDFLARE_FILE_LIMIT_MIB + " MiB per file");
  checkPrivate(file, join(dist, file));
}
const styles = files.filter((f) => f.endsWith(".css")).map((f) => readFileSync(join(dist, f), "utf8")).join("\n");
for (const page of pages) {
  const html = readFileSync(join(dist, page.file), "utf8");
  const inlineStyles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");
  for (const box of splitHeadings(html, styles + inlineStyles)) fail(page.file, "a heading sits beside its text, not above it, in " + box);
  checkHead(page, pages);
  checkBody(page, pages, csp);
  checkShareImage(page);
}
for (const file of files.filter((f) => f.endsWith(".css")))
  for (const m of readFileSync(join(dist, file), "utf8").matchAll(/url\(["']?([^"')]+)["']?\)/g)) checkRef(file, m[1] ?? "", pages);
for (const m of readFileSync(join(dist, "sitemap-0.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)) checkRef("index.html", m[1] ?? "", pages);
const manifest = JSON.parse(readFileSync(join(dist, "site.webmanifest"), "utf8")) as { icons: { src: string }[] };
for (const icon of manifest.icons) checkRef("index.html", icon.src, pages);
if (!readFileSync(join(dist, "robots.txt"), "utf8").includes("Sitemap: " + site.url + "/sitemap-index.xml")) fail("robots.txt", "does not name the sitemap");
if (ported.draft && pages.some((p) => p.ids.has("ported-demos"))) fail("index.html", "shows the ported demos while ported-demos.json is a draft");
if (!ported.draft && !pages.some((p) => p.file === "benchmarks/index.html" && p.ids.has("ported-demos"))) fail("benchmarks/index.html", "does not show the ported demos");
for (const name of readdirSync(join(root, VERSIONS)).filter((file) => file.endsWith(".json"))) checkVersion(basename(name, ".json"));
for (const [name, sha256] of Object.entries(installers.sha256)) checkInstaller(name, sha256);
if (!film) fail("index.html", "the film has no src");
else if (film.startsWith("/")) checkOwnFilm(film);
else await checkHostedFilm(film, csp);

if (problems.length > 0) {
  console.error(problems.map((p) => "✗ " + p).join("\n") + "\n\n" + problems.length + " to fix before publishing.");
  process.exit(1);
}
console.log("✓ " + pages.length + " pages and " + files.length + " files are ready to publish.");
