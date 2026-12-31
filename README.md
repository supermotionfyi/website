# supermotion.fyi

The website for [Super Motion](https://github.com/SuperNSH/supermotion), a command line tool that renders TSX to finished video.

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
| `bun run typecheck` | Type checks the site |
| `bun run brand` | Runs the brand kit's checks |
| `scripts/stills.sh` | Renders the OG images and the stills shown without WebGL. Needs `supermotion` on your PATH, or `SUPERMOTION=/path/to/supermotion` |

## Render the Runner

`runner/` is a Super Motion project. The page and the video share its poses, its shader and its worlds.

```sh
cd runner
supermotion render video.tsx --props '{"look":"riso","gravity":4,"size":"9:16"}' -o runner.mp4
```

`look` is one of pencil, riso, paper, comic, blueprint, pixel, cel, oil, line or 3d. `gravity` runs from -9.8 to 9.8. `size` is 16:9, 9:16 or 1:1.

## Where things are

- `runner/lib`: the figure, the run cycle, the camera and the shader source, which compiles to both WebGL and SkSL
- `src/stage`: the live stage, the Cursor and the controls
- `src/pages/index.astro`: the page
- `src/lib/facts.ts`: every command shown on the page, and the slot for the film
- [DESIGN.md](DESIGN.md): the idea, and where it leaves the brand kit's rules

To put the finished film on the page, save it as `public/film/launch.mp4` with a poster beside it and change `FILM` in `src/lib/facts.ts`.
