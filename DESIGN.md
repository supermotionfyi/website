# Design

## One shot, one line of code

The page is a single shot that never cuts. The Runner from the launch film runs behind the whole page, drawn live by a shader, and stands on one line of code. The visitor's pointer is the Cursor, the film's other character.

The Runner is one example of what Super Motion can draw, not the product. The page can host other demos later: a demo is a `runner/`-style folder with a composition, plus a scene on the page.

One rule holds everywhere: **anything yellow is yours to change**. Each part of the page adds one yellow value to the same line (`look`, `frame`, `gravity`, `size`), the world answers, and the last part hands over the command that renders the visitor's version with Super Motion.

- Violet belongs to the Runner. Yellow belongs to the Cursor and to what the Cursor can change. Neither is used for decoration.
- A look change tears across the page from right to left, as in the film. Each word, panel and control changes as the tear passes it.
- The first scroll changes the look, and each part after it has its own: riso, paper, comic, blueprint, then the ones the agent types. Once the visitor picks a look, the page keeps theirs.
- A half-typed look keeps the last world on screen. The stage is never empty.
- The dark looks quiet the scenery behind text. The bright ones put text on a strip of their own colour.
- The code line is the ground. Text steps aside when it would run into the line.
- The Runner reacts. They watch the pointer, slide under it, jump over it and swing at a click.

## Headings

Heading, then text, then content, from top to bottom. A heading never sits beside its text, at any width. `bun run verify` reads the built pages and their CSS and fails if one does. The brand kit's own check only sees plain heading tags in Tailwind grids.

## The benchmarks page

`/benchmarks/` has no stage. It follows the system's light or dark setting with its own look, `sheet`. It makes the strongest true case for Super Motion, widest win first.

- **Order.** Disk, memory and time as three charts on one screen, then FFrames' demos as a gallery, the five scenes, the install, and the CPU figure. Each screen has one thing that is largest.
- **Colour.** Super Motion is the only thing in colour: violet figures and a violet bar. Every other tool is grey. FFrames' compile is dark grey with an edge line, its render is lighter, and a gap and a label separate them. Yellow marks the chosen side of every switch. Hatching is always FFmpeg.
- **Claims.** Every ratio in a heading is worked out from the data and rounded down. The heading names the tool with the widest gap. If Super Motion stops leading, the wording changes with the data. Nothing claims "fastest overall".
- **Bars.** A bar's length is its value from the first paint and never grows into place. Super Motion's bar is thicker and lit, and drawn by one shared WebGL shader (`src/stage/sparkbar.ts`): a current flows to a white tip, and hover, focus or a tap sends a pulse that bursts into sparks there. It runs only while the bar is on screen and its machine is chosen, and not with reduced motion. Without WebGL it is a CSS gradient. Light and sparks may leave the bar; its solid edge is always the value. The bar itself is the element with `data-own="bar"`. Nothing around it clips, so light can spill past its tip.
- **Scenes.** One violet bar per scene, with a lettered mark for each other tool on the same scale. A mark inside the bar means that tool was faster. Marks that would collide drop to a second row. Ranges, first runs, memory and compile checks are in tables under "Every number".
- **Gallery.** One card per demo holds every machine's result. Of the demos shown on every machine, the four with the biggest gaps in seconds, machines added up, are large, ordered by their lowest ratio. The rest follow by name. Order and size never depend on the chosen machine. Rows hold four, three or two cards. If the count leaves a hole, the first rows hold fewer, wider cards, so pictures in a row are always the same height.
- **Switches.** Each card has its own machine switch, and it changes only that card. The switch above the gallery sets every card, and shows no choice while the cards differ. Both results sit in the same grid cell and the hidden one keeps its space, so nothing moves when you flip. Each machine keeps its own scale. A quiet line gives the other machine's two times. A demo that won on one machine has no switch and says "Shown on A100 only". The card switches work without JavaScript. The one above needs it and is hidden without it.
- **Links.** A card's address is `#<demo>`. `#<machine>-<demo>` opens the same card on that machine.
- **Pictures.** All are 16:10 crops chosen by hand, or letterboxed in the picture's own background colour. None shows a recognisable person or a wall of company logos. The Teej podcast is an illustration in the demo's colours, because every frame of it shows people.
- **Caveats.** The one line that says what was tested and shown stays above the gallery and covers every machine. Everything longer is in the details under each part.

## Progress by version

`/benchmarks/versions/` uses the same look and the same bars. Older versions are grey and the newest is violet, oldest on top.

- **Order.** The biggest improvement is one large pair of bars. The rest are in groups: less time, about the same (under 1% apart) and more time. Slower and failed demos are always shown.
- **Scale.** Each demo has its own scale, so the gap between its bars is the change.
- **Claims.** The heading and the counts come from the data. Gains round down.

## From the brand kit

Header with its frosted blur, footer and credit, buttons, copy rows, Onest and JetBrains Mono, spacing steps, focus rings and the head tags.

## Deliberate breaks

| Kit rule | What we do | Why |
|---|---|---|
| One palette, light and dark | Ten palettes, one per look, in `src/styles/looks.css`. No theme toggle | The look is the theme, and the visitor picks it in the code line |
| Orange is the accent | Yellow marks what can be changed. Everything else is ink | One colour with one meaning |
| Titles stay on the type scale | Titles up to 11rem, and each look draws them its own way: outlined, misprinted, extruded, inked | The type is part of the world, so it changes medium too |
| Content sits in bordered cards and grids | No cards. Text sits on strips of the world's own colour over a full screen stage | A picture this busy needs solid ground behind small text |
| The system pointer is left alone | With a mouse, the Cursor replaces it. The tip is the exact click point and it shrinks near controls | The pointer is a character. On touch screens it acts on its own and follows taps. With reduced motion the system pointer stays |
| Wordmark ends in a square | The bolt leads and the square is gone | Super Motion has its own mark |
| Footer shader is a heat field over the page colour | The page colour breaks up into dither cells, warmed by the pointer, and opens onto the live stage. The Runner crosses the wordmark, and its yellow square changes the look | The kit's footer idea, drawn by the shader that is already running |
| Figures stay on the type scale | The benchmark figures go up to 27rem | The number is the picture |
| Hover only changes colour | A demo's picture moves closer by 3.5% on hover and focus | It is a film still, and the move says so. Reduced motion turns it off |
| Sections share one rhythm | Each part is a tall, open stretch of the same shot | The camera moves between them, so they need room |

## Reduced motion, no WebGL, no script

- Reduced motion shows one composed frame, and the bars keep their streaks but do not move. Every value still works and the picture changes at once, without the tear. Scrolling does not change the look.
- If the stage fails or the graphics context is lost, the page shows the still and tries again, up to three times.
- Without WebGL, the page shows stills of the same worlds, rendered by Super Motion. The look still changes; the frame, gravity and size controls are hidden because a still cannot answer them.
- Without JavaScript, the page keeps the pencil still, all the text, all the commands and all the results.
