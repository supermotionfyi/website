import type { APIRoute } from "astro";
import { BENCHMARKS, CPU_ONLY, INSTALL, INSTALL_WINDOWS, PHYSICS, START, VERSIONS } from "#src/lib/facts.ts";
import { versions } from "#src/lib/versions.ts";
import site, { REFERENCE, REPO } from "#src/site.ts";

const text = `# ${site.name}

> ${site.description}

Super Motion is a command line tool in development, under the MIT licence. It is tested on macOS and on Linux with NVIDIA graphics cards; Windows is covered by CI only.

## Install

- macOS and Linux: \`${INSTALL}\`
- Windows: \`${INSTALL_WINDOWS}\`

You need two command line programs: Super Motion and FFmpeg (\`ffmpeg\` and \`ffprobe\`). Without FFmpeg, the system's own encoder can write some codecs. You do not need a browser download, a Rust toolchain or a compile step.

Super Motion can render on the CPU alone with \`--renderer cpu\`: ${CPU_ONLY.cpu} fps. ${CPU_ONLY.what} Heavy or ray-traced 3D is slow without a graphics card.

The Studio (\`supermotion preview\`), a native video editor, is in Alpha.

## First video

\`\`\`sh
${START.join("\n")}
\`\`\`

## Links

- [Website](${site.url}/)
- [Benchmarks](${site.url}${BENCHMARKS.path})${versions() ? `\n- [Speed, version by version](${site.url}${VERSIONS.path})` : ""}
- [Physics tests](${site.url}${PHYSICS.path})
- [README](${REPO}#readme)
- [Reference](${REFERENCE})
- [Changelog](${REPO}/blob/master/CHANGELOG.md)
`;

export const GET: APIRoute = () => new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
