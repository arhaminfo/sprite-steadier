# Sprite Steadier

Two offline tools for transparent sprite sheets. **Check** how far the footline jumps between frames and **align** the artwork without resizing the grid. Useful when individual drawings were trimmed or padded differently.

## Try it

1. Download this repository using **Code → Download ZIP**. Extract it, keeping `index.html` and `grid.js` together.
2. Open `index.html` in a modern desktop browser. No server, package installation, API key, or account is needed.
3. Press **Pause** and step through the six-frame fox demo. The original has 6 pixels of drift. The mint line marks the target. The orange line shows the bottom of a raised frame.
4. Drop a PNG or WebP sheet, then set columns and rows. The input should be a single still image with equal cells, no gutters and transparent padding. Cells are read left to right, then top to bottom.
5. Check the edge and empty-cell counts. **Report JSON** saves the measurements. **Export PNG** creates a separate aligned copy. The page has no network calls or analytics.

## What gets changed

The lowest included pixel in each cell determines its baseline. The aligner moves the other frames down to match the deepest occupied row. Blank cells keep their timing. Horizontal shifts are off by default. Enable centering only if you want the visible bounding boxes centered, since a long sword or tail can shift that center.

The default minimum alpha of 1 keeps all visible pixels. Raising it **discards** pixels below the cutoff, including translucent details. Original files are never overwritten by the tool. Browsers can round color values during decoding and PNG export.

This is for grounded loops such as a walk or idle. Split jumps, flying effects and separate animations before aligning. Painted shadows count as artwork. The tool cannot infer where a foot is or reconstruct art already clipped in the source.

Limits are 1,024 cells, 8,192 pixels per side and 8,388,608 total pixels. Opaque sheets can be inspected but PNG export requires transparency.

## Report and reuse

`grid.js` exports `inspectGrid(image, columns, rows, minAlpha, center)` and `alignGrid(image, report)` to Node and can also run as a classic browser script. Pass an object containing width, height and a flat RGBA data array. Use the report from the same image. Alignment returns a new Uint8ClampedArray.

The JSON uses zero-based pixel coordinates from the top left. Each frame has its source cell origin (x, y), local bounds or null, an edge flag and signed offsets (dx, dy). Positive offsets move right and down. The shared baseline is the edge immediately below the last occupied pixel. Spread is measured before correction in pixels.

## Tests and contributions

Run `node --test grid.test.js` with Node 20 or newer. No dependencies. For bug reports, include browser, grid dimensions, expected result and a small example that you have permission to share. Please keep proprietary game art private.

MIT licensed. Maintained by [arhaminfo](https://github.com/arhaminfo).
