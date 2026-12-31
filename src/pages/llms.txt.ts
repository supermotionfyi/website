import type { APIRoute } from "astro";
import { INSTALL, INSTALL_WINDOWS, START } from "#src/lib/facts.ts";
import site, { REFERENCE, REPO } from "#src/site.ts";

const text = `# ${site.name}

> ${site.description}

Super Motion is a command line tool in development, under the MIT licence. It is tested on macOS; Linux and Windows are covered by CI only.

## Install

- macOS and Linux: \`${INSTALL}\`
- Windows: \`${INSTALL_WINDOWS}\`

## First video

\`\`\`sh
${START.join("\n")}
\`\`\`

## Links

- [Website](${site.url}/)
- [README](${REPO}#readme)
- [Reference](${REFERENCE})
- [Changelog](${REPO}/blob/master/CHANGELOG.md)
`;

export const GET: APIRoute = () => new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
