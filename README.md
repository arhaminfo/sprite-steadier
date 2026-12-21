# Sprite Steadier

Two offline tools for regular sprite grids. **Check** how far the footline jumps between frames and **align** the artwork without resizing the grid. Useful when individual drawings were trimmed or padded differently.

## Try it

1. Download this repository using **Code → Download ZIP**. Extract it, keeping `index.html` and `grid.js` together.
2. Open `index.html` in a modern desktop browser. No server, package installation, API key, or account is needed.
3. Press **Pause** and step through the six-frame fox demo. The original has 6 pixels of drift. The mint line marks the target. The orange line shows the bottom of a raised frame.
4. Drop a PNG or WebP sheet, then set columns and rows. Use a still image with equal cells. For sheets with a border or dividers, open **Sheet margins, gaps & edge extrusion** and enter the pixel widths. Cells are read left to right, then top to bottom.
5. Check the edge and empty-cell counts. **Report JSON** saves the measurements. **Export PNG** creates a separate aligned copy. The page has no network calls or analytics.

## Common workflows

| Problem | Settings |
| --- | --- |
| A walk bounces because frames have different bottom padding | Use **Whole sheet** for one grounded loop or **Per row** for one animation per row. |
| Card art or an individual tile needs editing | Select the thumbnail, then **Original frame PNG**. The crop ignores alignment and alpha cutoff. |
| Jump poses lose their intended height | Choose **Keep original Y** and leave centering off. This also works for opaque tiles. |
| Colored dividers appear in the animation | Set **Margin X/Y** for equal outer borders on opposing sides and **Gap X/Y** between cells. Check the thumbnails before export. |
| Neighboring colors appear at tile edges with linear filtering | Try **Extrude** of 1 or 2 px. Sample the inner rectangles from the JSON. This can reduce texture bleeding but cannot fix every mipmap, shader or UV issue. |

Example: for a 71 × 37 px sheet of 4 × 2 cells, set both margins to 2 px and both gaps to 1 px. Each cell is 16 × 16 px. Extrusion of 1 px produces a 72 × 36 px atlas. The inner frames start at (1,1), (19,1), (37,1) and (55,1) on the first row. Use an offset of 1 and separation of 2 in both axes.

These workflows address [frame extraction requests](https://github.com/godotengine/godot-proposals/discussions/8910) and [texture padding concerns](https://github.com/godotengine/godot-proposals/issues/7139). This is an independent browser utility. It does not change the engine.

## What gets changed

The lowest included pixel in each cell determines its baseline. Whole sheet mode moves the other frames down to match the deepest occupied row. Blank cells keep their timing. Horizontal shifts are off by default. Enable centering only if you want the visible bounding boxes centered, since a long sword or tail can shift that center.

The default minimum alpha of 1 keeps all visible pixels. Raising it **discards** pixels below the cutoff, including translucent details. Original files are never overwritten by the tool. Browsers can round color values during decoding and PNG export.

Use automatic alignment for grounded loops. A low sword can be mistaken for the footline. Separate mixed actions before aligning or keep their original positions. Borders and gaps are removed on PNG export. Extrusion copies each aligned cell’s outermost pixels, including corners, into a new border of 0–8 px per side. Painted shadows count as artwork. The tool cannot infer where a foot is or reconstruct art already clipped in the source.

Limits are 1,024 cells, 8,192 pixels per side and 16,777,216 total pixels. Both input and output must fit. Opaque sheets can be sliced and padded, but only transparent artwork can be shifted inside a cell. The preview measures the original spread across all rows.

## Report and reuse

`grid.js` exports `inspectGrid(image, columns, rows, minAlpha, center, options)` and `alignGrid(image, report)` to Node and can also run as a classic browser script. Pass an object containing width, height and a flat RGBA data array. Use the report from the same image. Alignment returns a new Uint8ClampedArray.

The optional last argument accepts `{marginX, marginY, gapX, gapY, extrude, mode}`. Numeric options default to zero. Mode is `sheet` (default), `row` or `keep`. Read `outputWidth` and `outputHeight` for the returned RGBA size.

The version 2 JSON uses zero-based pixel coordinates from the top left. Each frame has its source cell origin (x, y), local bounds or null, an edge flag and signed offsets (dx, dy). Positive offsets move right and down. The exported inner rectangle starts at (outX, outY) and uses cellWidth × cellHeight. Each frame’s target is its applied baseline, or null in keep mode. The sheet baseline is the edge immediately below the last occupied pixel. Spread is measured before correction in pixels.

## Tests and contributions

Run `node --test grid.test.js` with Node 20 or newer. No dependencies. The tests cover blank cells, alpha cutoff, padding, per-row shifts, corner isolation and 100 deterministic sheets. For bug reports, include browser, grid dimensions, expected result and a small example that you have permission to share. Please keep proprietary game art private.

MIT licensed. Maintained by [arhaminfo](https://github.com/arhaminfo).
