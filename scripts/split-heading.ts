type Box = { tag: string; on: Map<string, string>; classes: Set<string>; kids: Box[]; parent: Box | undefined };
type Simple = { tag: string | undefined; classes: string[]; ids: string[]; attributes: [string, string | undefined][] };
type Layout = { selector: Simple[]; grid: boolean; flex: boolean; column: boolean; row: boolean };

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const HEADING = /^h[1-6]$/;
const BODY_TEXT = new Set(["p", "ul", "ol", "dl", "blockquote", "pre", "table"]);

function splitAt(text: string, separator: RegExp) {
  const parts = [""];
  let depth = 0;
  for (const letter of text) {
    if ("([".includes(letter)) depth++;
    if (")]".includes(letter)) depth--;
    if (depth === 0 && separator.test(letter)) parts.push("");
    else parts[parts.length - 1] += letter;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

function closing(text: string, open: number) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "(") depth++;
    if (text[i] === ")" && --depth === 0) return i;
  }
  return text.length;
}

function alternatives(selector: string): string[] {
  const found = /:(is|where|not|has|nth-[a-z-]+)\(/.exec(selector);
  if (!found) return [selector];
  const open = found.index + found[0].length - 1, end = closing(selector, open);
  const before = selector.slice(0, found.index), after = selector.slice(end + 1);
  const inner = found[1] === "is" || found[1] === "where" ? splitAt(selector.slice(open + 1, end), /,/) : [""];
  return inner.flatMap((option) => alternatives(before + option + after));
}

function simple(compound: string): Simple {
  const name = String.raw`((?:\\.|[\w-]|[^\x00-\x7f])+)`, plain = (text: string) => text.replace(/\\(.)/g, "$1");
  const all = (mark: string) => [...compound.matchAll(new RegExp(String.raw`(?<!\\)` + mark + name, "g"))].map((m) => plain(m[1] ?? ""));
  return {
    tag: /^[a-z][\w-]*/.exec(compound)?.[0],
    classes: all("\\."),
    ids: all("#"),
    attributes: [...compound.matchAll(/\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]/g)].map((m) => [m[1] ?? "", m[2]]),
  };
}

const tracks = (value: string) => splitAt(value.replace(/\[[^\]]*\]/g, " "), /\s/).reduce((sum, track) => sum + (/^repeat\(\s*1\s*,/.test(track) ? 1 : /^(?:repeat\(|subgrid)/.test(track) ? 2 : 1), 0);

function layoutOf(declarations: string) {
  const value = (name: string) => new RegExp("(?:^|;)\\s*" + name + "\\s*:\\s*([^;]+)").exec(declarations)?.[1]?.trim() ?? "";
  const direction = value("flex-direction") + " " + value("flex-flow");
  return {
    grid: tracks(value("grid-template-columns")) > 1 || /\bcolumn\b/.test(value("grid-auto-flow")) || /^\d/.test(value("columns")),
    flex: /^(?:inline-)?flex$/.test(value("display")),
    column: direction.includes("column"),
    row: direction.includes("row"),
  };
}

function layouts(css: string): Layout[] {
  const found: Layout[] = [], stack: string[] = [];
  let text = "";
  const close = () => {
    const layout = layoutOf(text), selector = stack.findLast((name) => !name.startsWith("@"));
    text = "";
    if (!selector || /:(?:before|after)\b/.test(selector) || !Object.values(layout).includes(true)) return;
    for (const one of splitAt(selector, /,/).flatMap(alternatives))
      found.push({ ...layout, selector: splitAt(one.replace(/(?<!\\):[a-z-]+/g, ""), /[\s>+~]/).map(simple) });
  };
  for (const letter of css.replace(/\/\*[\s\S]*?\*\//g, "")) {
    if (letter === "{") {
      const at = text.lastIndexOf(";") + 1, name = text.slice(at).trim();
      text = text.slice(0, at);
      close();
      stack.push(name);
    } else if (letter === "}") {
      close();
      stack.pop();
    } else text += letter;
  }
  return found;
}

const fits = (box: Box, { tag, classes, ids, attributes }: Simple) =>
  (!tag || tag === box.tag) && classes.every((name) => box.classes.has(name)) && ids.every((id) => box.on.get("id") === id) && attributes.every(([name, value]) => box.on.has(name) && (value === undefined || box.on.get(name) === value));

function matches(box: Box, selector: Simple[]) {
  const last = selector.at(-1);
  if (!last || !fits(box, last) || !(last.tag || last.classes.length + last.ids.length + last.attributes.length)) return false;
  let at: Box | undefined = box.parent;
  for (const part of selector.slice(0, -1).toReversed()) {
    while (at && !fits(at, part)) at = at.parent;
    if (!at) return false;
    at = at.parent;
  }
  return true;
}

function tree(html: string) {
  const root: Box = { tag: "", on: new Map(), classes: new Set(), kids: [], parent: undefined };
  let at = root;
  for (const m of html.matchAll(/<(\/?)([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/g)) {
    const tag = m[2] ?? "", rest = m[3] ?? "";
    if (m[1]) {
      let open: Box | undefined = at;
      while (open && open.tag !== tag) open = open.parent;
      if (open?.parent) at = open.parent;
      continue;
    }
    const on = new Map([...rest.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map((a) => [a[1] ?? "", a[2] ?? ""]));
    const box: Box = { tag, on, classes: new Set((on.get("class") ?? "").split(/\s+/).filter(Boolean)), kids: [], parent: at };
    at.kids.push(box);
    if (!VOID.has(tag) && !rest.endsWith("/")) at = box;
  }
  return root;
}

const inside = (box: Box): Box[] => [box, ...box.kids.flatMap(inside)];

function sideBySide(box: Box, rules: Layout[]) {
  const own = rules.filter((rule) => matches(box, rule.selector)), inline = layoutOf(box.on.get("style") ?? "");
  const has = (key: "grid" | "flex" | "column" | "row") => inline[key] || own.some((rule) => rule[key]);
  return has("grid") || (has("flex") && (!has("column") || has("row")));
}

function splits(box: Box) {
  const kids = box.kids.map((kid) => inside(kid).map(({ tag }) => tag)).map((names) => ({ heading: names.find((name) => HEADING.test(name)), text: names.some((name) => BODY_TEXT.has(name)) }));
  const first = kids.find((kid) => kid.heading);
  return first !== undefined && kids.some((kid) => kid.heading !== first.heading && (kid.heading ?? kid.text));
}

export function splitHeadings(html: string, css: string): string[] {
  const rules = layouts(css), main = inside(tree(html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, ""))).find((box) => box.tag === "main");
  if (!main) return ["(no main element)"];
  return inside(main).filter((box) => splits(box) && sideBySide(box, rules)).map((box) => "<" + box.tag + ' class="' + [...box.classes].join(" ") + '">');
}
