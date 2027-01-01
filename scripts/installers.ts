import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import pinned from "../src/data/installers.json" with { type: "json" };
import { REPO } from "../src/site.ts";

const tag = process.argv[2] ?? pinned.tag;
if (!/^(v\d+\.\d+\.\d+|[0-9a-f]{40})$/.test(tag)) throw new Error("give a release tag such as v0.2.4 or a full commit id, not " + tag);
const ref = tag.startsWith("v") ? "refs/tags/" + tag : tag;

const local = process.env.SUPERMOTION_SOURCE;
const raw = REPO.replace("github.com", "raw.githubusercontent.com");

async function source(name: string) {
  if (local) return execFileSync("git", ["-C", local, "show", ref + ":" + name]);
  const response = await fetch(raw + "/" + ref + "/" + name);
  if (!response.ok) throw new Error(name + " at " + tag + " answered " + response.status);
  return Buffer.from(await response.arrayBuffer());
}

const copies = await Promise.all(Object.keys(pinned.sha256).map(async (name) => ({ name, bytes: await source(name) })));
for (const { name, bytes } of copies) writeFileSync(join(import.meta.dirname, "../public", name), bytes);
const sha256 = Object.fromEntries(copies.map(({ name, bytes }) => [name, createHash("sha256").update(bytes).digest("hex")]));
writeFileSync(join(import.meta.dirname, "../src/data/installers.json"), JSON.stringify({ tag, sha256 }, null, 2) + "\n");
console.log("✓ " + Object.keys(sha256).join(" and ") + " now match " + tag);
