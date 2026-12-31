import skyPencil from "#runner/plates/sky-pencil.webp?url";
import nearPencil from "#runner/plates/near-pencil.webp?url";
import floorPencil from "#runner/plates/floor-pencil.webp?url";
import skyRiso from "#runner/plates/sky-riso.webp?url";
import nearRiso from "#runner/plates/near-riso.webp?url";
import floorRiso from "#runner/plates/floor-riso.webp?url";
import skyPaper from "#runner/plates/sky-paper.webp?url";
import nearPaper from "#runner/plates/near-paper.webp?url";
import floorPaper from "#runner/plates/floor-paper.webp?url";
import skyComic from "#runner/plates/sky-comic.webp?url";
import nearComic from "#runner/plates/near-comic.webp?url";
import floorComic from "#runner/plates/floor-comic.webp?url";
import skyBlueprint from "#runner/plates/sky-blueprint.webp?url";
import nearBlueprint from "#runner/plates/near-blueprint.webp?url";
import floorBlueprint from "#runner/plates/floor-blueprint.webp?url";
import skyPixel from "#runner/plates/sky-pixel.webp?url";
import nearPixel from "#runner/plates/near-pixel.webp?url";
import floorPixel from "#runner/plates/floor-pixel.webp?url";
import skyCel from "#runner/plates/sky-cel.webp?url";
import nearCel from "#runner/plates/near-cel.webp?url";
import floorCel from "#runner/plates/floor-cel.webp?url";
import skyOil from "#runner/plates/sky-oil.webp?url";
import nearOil from "#runner/plates/near-oil.webp?url";
import floorOil from "#runner/plates/floor-oil.webp?url";
import skyLine from "#runner/plates/sky-line.webp?url";
import nearLine from "#runner/plates/near-line.webp?url";
import floorLine from "#runner/plates/floor-line.webp?url";
import skySolid from "#runner/plates/sky-3d.webp?url";
import nearSolid from "#runner/plates/near-3d.webp?url";
import floorSolid from "#runner/plates/floor-3d.webp?url";
import type { Look } from "#runner/lib/looks.ts";

export const plates: Record<Look, { sky: string; near: string; floor: string }> = {
  pencil: { sky: skyPencil, near: nearPencil, floor: floorPencil },
  riso: { sky: skyRiso, near: nearRiso, floor: floorRiso },
  paper: { sky: skyPaper, near: nearPaper, floor: floorPaper },
  comic: { sky: skyComic, near: nearComic, floor: floorComic },
  blueprint: { sky: skyBlueprint, near: nearBlueprint, floor: floorBlueprint },
  pixel: { sky: skyPixel, near: nearPixel, floor: floorPixel },
  cel: { sky: skyCel, near: nearCel, floor: floorCel },
  oil: { sky: skyOil, near: nearOil, floor: floorOil },
  line: { sky: skyLine, near: nearLine, floor: floorLine },
  "3d": { sky: skySolid, near: nearSolid, floor: floorSolid },
};
