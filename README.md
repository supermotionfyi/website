# supermotion.fyi

The website for [Super Motion](https://github.com/supermotionfyi/supermotion), a command line tool that renders TSX to finished video.

The page is one continuous shot with one line of code in it: `<Runner look="pencil" />`. Anything yellow is yours to change, and the world the Runner is in changes with it.

## Run it

You need [Bun](https://bun.sh) 1.5.

```sh
bun install
bun run dev
```

| Command | What it does |
|---|---|
| `bun run build` | Builds the static site to `dist/` and checks the built pages |
| `bun run preview` | Serves `dist/` |
| `bun run drafts` | Builds the site with the unreleased version's results to `dist-drafts/` and serves it |
| `bun run typecheck` | Type checks the site |
| `bun run brand` | Runs the brand kit's checks |
| `bun run verify` | Builds, type checks, runs the brand checks, checks everything in `dist/`, then does a dry run of the deploy. Needs no Cloudflare login |
| `bun run deploy` | Runs `verify`, then publishes `dist/` |
| `bun run installers v0.2.4` | Copies `install.sh` and `install.ps1` from that release tag of Super Motion |
| `scripts/stills.sh` | Renders the OG images and the stills shown without WebGL. Needs `supermotion` on your PATH, or `SUPERMOTION=/path/to/supermotion` |

## Render the Runner

`runner/` is a Super Motion project. The page and the video share its poses, its shader and its worlds.

```sh
cd runner
supermotion render video.tsx --props '{"look":"riso","gravity":4,"size":"9:16"}' -o runner.mp4
```

`look` is one of pencil, riso, paper, comic, blueprint, pixel, cel, oil, line or 3d. `gravity` runs from -9.8 to 9.8. `size` is 16:9, 9:16 or 1:1.

## How the page draws the Runner

Super Motion does not run in the browser. The figure, the run cycle, the camera and the shader are plain TypeScript in `runner/lib`, written once and drawn in two places:

- `supermotion` runs `runner/video.tsx` and draws it with Skia. The OG images, the stills and any video you render come from here.
- The page imports the same files and draws them with a small WebGL2 painter in `src/stage`. It uses no three.js and no CanvasKit.

The Runner is one example. A composition can be about anything.

## Where things are

- `runner/lib`: the figure, the run cycle, the camera and the shader source, which compiles to both WebGL and SkSL
- `src/stage`: the live stage, the Cursor and the controls
- `src/pages/index.astro`: the home page
- `src/pages/benchmarks.astro`: the benchmarks page
- `src/pages/benchmarks/[versions].astro`: progress by version
- `scripts/split-heading.ts`: the check that stops a heading from sitting beside its text
- `src/assets/demos`: the pictures in the demo gallery, and `src/lib/pictures.ts`: their descriptions
- `src/lib/facts.ts`: every command shown on the page, the film's details, the CPU figure and the first build time
- [DESIGN.md](DESIGN.md): the idea, and where it leaves the brand kit's rules

## Install scripts

The official install commands are:

```sh
curl -fsSL https://supermotion.fyi/install.sh | sh
```

```powershell
irm https://supermotion.fyi/install.ps1 | iex
```

`public/install.sh` and `public/install.ps1` are byte-for-byte copies from [Super Motion](https://github.com/supermotionfyi/supermotion), served as plain text and cached for five minutes. `src/data/installers.json` records the tag they came from and their SHA-256, and `verify` fails if a built file differs. Change the scripts in the Super Motion repository, never here.

The tag pins the script only. The script itself picks which Super Motion build to download.

After a release that changes either script:

```sh
bun run installers v0.2.5
bun run verify
```

Then commit both scripts and `src/data/installers.json`. To copy from a local clone instead of GitHub, set `SUPERMOTION_SOURCE` to its folder. Nothing notices a new release by itself.

After publishing, both `diff` commands should print nothing, and the headers should say `200`, `text/plain; charset=utf-8`, `nosniff` and `max-age=300`:

```sh
curl -fsSL https://supermotion.fyi/install.sh | diff - public/install.sh
curl -fsSL https://supermotion.fyi/install.ps1 | diff - public/install.ps1
curl -sSI https://supermotion.fyi/install.sh
curl -sSI https://supermotion.fyi/install.ps1
```

## Analytics

Firebase Analytics comes from the brand kit: `SiteLayout` loads it when `firebase` in `src/site.ts` is filled in. It runs in production builds only, which includes `bun run preview`. Set `PUBLIC_ANALYTICS=false` to build without it. It does not ask for consent. `/privacy/` says what is collected, and `public/_headers` lists the hosts it needs.

## The film

`src/film/url.ts` says where the film is, and that line is the only thing to change when it moves. `FILM` in `src/lib/facts.ts` holds its poster and text. It never plays by itself: the button starts it, with sound unless the visitor turns it off first, and until then only the poster is downloaded. The Runner behind the page rests while the film plays.

## Publish

The site is a Cloudflare Worker with static files and no server code. `cloudflare.config.ts` sets its name, its 404 page and its domain, which comes from `src/site.ts`. `public/_headers` sets caching and security headers. The CLI is Cloudflare's `cf`, installed with the other packages. It runs on Node.js, not on Bun, so you need a current Node.js too.

### The film

Workers static files can be at most 25 MiB each, and they do not answer range requests, which Safari needs to play video. So the film is in the R2 bucket `supermotion-media`, served from `media.supermotion.fyi`. The copy in `src/film` is not published.

To publish a new cut, upload it under a new name and put that name in `src/film/url.ts`. Never replace a file under the same name: two rules on the `supermotion.fyi` zone keep everything on `media.supermotion.fyi` for a year, at Cloudflare's edge and in browsers.

```sh
bunx cf r2 objects put launch-2.mp4 --bucket-name supermotion-media --file src/film/launch.mp4 --content-type video/mp4
```

If the film moves to another host, add that host to `media-src` in `public/_headers`.

### The site

Every push to `master` is checked and then published by `.github/workflows/ci.yml`. Pull requests are checked and never published. Changes to only the Markdown files at the top of the repo skip both.

The deploy job reads two secrets from the `cloudflare` environment, which only `master` can use: `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`.

To publish by hand, sign in with `bunx cf auth login` and run `bun run deploy`. The domain has to be a zone in the account you signed in to. To send `www.supermotion.fyi` to the main address, add a proxied DNS record for `www` and a Redirect Rule in the dashboard.

If `verify` says an inline script would be blocked, a brand kit update changed that script. Put the hash it prints in `script-src` in `public/_headers`.

## Benchmarks

`/benchmarks/` holds every result, and the home page shows a few of them. Both read `src/data/benchmarks.json`. The four-tool results are shown while `published` is `true`. The build stops unless every tool has one result for every scene and track, and one `setup` entry.

A result that worked has `status` `ok`, `version` and `seconds` with `median`, `min` and `max`. `cold`, `compile` (both in seconds), `memory` (in MB), `encoder` and `note` are optional. One that did not has `status` `failed`, `unsupported` or `invalid`, and a `note` that says what happened. Super Motion is listed first, then the others from fastest to slowest in total. The totals, the ratios in the headings and the sentence that names the fastest tool are worked out from the file.

Each `setup` entry has the `tool` and these fields:

- `install`: seconds to install from an empty folder, first compile included
- `recompile`: extra seconds to compile after changing one line, or `null` if the tool has no compile step. The page then says "no compile step", and the build stops if one of that tool's results has a `compile` time.
- `disk_gb`: disk space after the install, in GB, without FFmpeg
- `ffmpeg_gb`: the size of the FFmpeg copy it installs, in GB, or `null` if it uses the system's

The measuring rules are in [supermotionfyi/benchmarks](https://github.com/supermotionfyi/benchmarks).

### Ported demos

The FFrames demos on `/benchmarks/` read `src/data/ported-demos.json`. While `draft` is `true` they show in `bun run dev` and are left out of the build. Set it to `false` once every machine has its results.

Each entry in `machines` has these fields:

- `id`: the machine's name in links, like `#colab-beta`
- `label`: the machine's full name
- `short`: its name in the switch above the gallery, like `Colab A100`
- `tag`: its name in the switch on each card, like `A100`
- `date`: the day of the run, like `2026-12-31`
- `supermotion_version`: the version as text
- `tested`: how many demos were tried on that machine, with the ones not listed and the failed ones included
- `demos`: one entry per demo shown, with `id`, `name`, `kind` (`2D` or `3D`), `frames`, `width`, `height`, `fps`, `supermotion_seconds`, `fframes_compile_seconds` and `fframes_render_seconds`

List only the demos where `supermotion_seconds` is below compile and render added together. The rest are counted in `tested`. The page has one card per demo with the results of every machine that lists it. A card with only one machine says so. Of the demos shown on every machine, the four with the biggest gaps in seconds, all machines added up, get large pictures. The page leaves out any demo in the list that did not finish sooner, and says how many were tested and how many are shown. The build stops if a published machine has a missing value or nothing to show.

### Progress by version

`/benchmarks/versions/` compares Super Motion with its earlier versions and keeps every result. It reads every file in `src/data/versions`, one per release. The newest version is violet and the ones before it are grey.

To add a release:

1. Measure the same demos on a machine that is already in the folder, with the same settings. Save the results as `src/data/versions/next.json`, with `"version": "next release"` and `"draft": true`. Copy the shape of the newest file there.
2. Run `bun run drafts` and look at the page. Nothing else needs editing.
3. On release day, set `version` to the number, remove `draft`, rename the file to match, like `0.2.5.json`, and run `bun run verify`.

A draft never reaches the published site. Until there are two released versions to compare, the build leaves out the page, its sitemap entry and every link to it. To see a draft, use `bun run dev`, or `bun run drafts`, which builds into `dist-drafts/` and serves that. `bun run verify` and `bun run deploy` never use that folder.

Each file has `version` and `runs`. Each run has:

- `test` and `machine.id`: runs with the same two are compared
- `name`, `machine.label`, `settings` and `method`: these must match the earlier run word for word
- `date`, and `notes`, which can be empty
- `first`: `true` only for the first run of a test on a machine, which has nothing to compare with yet
- `tools`: what was measured, `supermotion` included
- `results`: one entry per demo, with `seconds` for each tool, or `failed` and the reason. `min`, `max`, `cold`, `compile` (in seconds) and `memory` (in MB) are optional

The build stops if a time is missing, if a run has no earlier run and is not marked `first`, if the settings or the size of a demo changed, or if a demo from the earlier version is left out. List slower and failed demos too. If a demo's picture changed, set `redrawn` to `true` on it: its comparison then starts again from that version.

### Demo pictures

Each demo needs `src/assets/demos/<id>-1280.avif` (1280×800), `<id>-640.avif` (640×400) and a description in `src/lib/pictures.ts`, or the build stops.

The pictures are frames of Super Motion's own renders of the ports of FFrames' demos, which are MIT licensed. The one for Teej podcast is an illustration. The licence covers the code: check the rights to the photos, drawings, logos and other media in the frames before publishing. Do not use a frame that shows a recognisable person or a wall of company logos.
