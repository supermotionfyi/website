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

`/benchmarks/` has no stage. It follows the system's light or dark setting with its own look, `sheet`.

- Super Motion's bar is violet, with streaks and a light running along it. It is CSS only, it runs only while the bar is on screen, and it speeds up on hover and focus. In the compact lists it moves only then.
- Every other tool's bar is grey, with the same height and scale. Orange is always compiling. Hatching is always FFmpeg.
- A bar's length is its value from the first paint. It never grows into place.
- Each kind of fact has one icon and one colour: time blue, compiling orange, memory green, disk pink, the machine teal, and the video's size, rate and frames in soft ink. The colours are in `src/styles/looks.css`.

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
| Sections share one rhythm | Each part is a tall, open stretch of the same shot | The camera moves between them, so they need room |

## Reduced motion, no WebGL, no script

- Reduced motion shows one composed frame, and the bars keep their streaks but do not move. Every value still works and the picture changes at once, without the tear. Scrolling does not change the look.
- If the stage fails or the graphics context is lost, the page shows the still and tries again, up to three times.
- Without WebGL, the page shows stills of the same worlds, rendered by Super Motion. The look still changes; the frame, gravity and size controls are hidden because a still cannot answer them.
- Without JavaScript, the page keeps the pencil still, all the text, all the commands and all the results.
