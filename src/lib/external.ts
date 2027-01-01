import { brandkit_kit_contact_opens_new_tab as newTab } from "$paraglide/messages/brandkit_kit_contact_opens_new_tab.js";
import { leaves } from "#src/lib/leaves.ts";

const LINK = /<a(?=\s)((?:"[^"]*"|[^">])*)>([\s\S]*?)\s*<\/a>/g;
const ARROW = '<svg class="away" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10"></path><path d="M7 17 17 7"></path></svg>';

export function markExternal(html: string, home: string) {
  return html.replace(LINK, (link: string, attributes: string, body: string) => {
    const href = attributes.match(/\shref="((?:https?:\/\/|\/|#)[^"]*)"/)?.[1];
    if (!href || /\sdownload[\s=]/.test(attributes + " ")) return link;
    const plain = attributes.replace(/\s(?:target|rel)="[^"]*"/g, "");
    if (!leaves(href, home)) return "<a" + plain + ">" + body + "</a>";
    const note = body.includes(newTab()) ? "" : '<span class="sr-only"> (' + newTab() + ")</span>";
    return "<a" + plain + ' target="_blank" rel="noopener noreferrer">' + body + ARROW + note + "</a>";
  });
}
