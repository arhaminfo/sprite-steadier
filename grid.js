// Pure analysis for an RGBA image. Coordinates start at the top left.
// A baseline is the edge immediately below the lowest included pixel.
function inspectGrid(image, cols, rows, threshold = 1, center = false) {
  const {width, height, data} = image;
  if (![cols, rows, width, height, threshold].every(Number.isSafeInteger)
      || Math.min(cols, rows, width, height, threshold) < 1 || threshold > 255)
    throw Error('Use positive whole numbers and an alpha threshold from 1 to 255.');
  if (cols * rows > 1024) throw Error('Use at most 1,024 cells per sheet.');
  if (width % cols || height % rows)
    throw Error('The image dimensions must divide evenly by the grid.');
  if (data.length !== width * height * 4) throw Error('Expected RGBA pixels.');
  const w = width / cols, h = height / rows;
  const frames = [];
  let topLine = h, baseline = 0, empty = 0, edge = 0, opaque = true;
  for (let i = 0; i < cols * rows; i++) {
    const x = (i % cols) * w, y = Math.floor(i / cols) * h;
    let left = w, right = -1, top = h, bottom = -1;
    for (let v = 0; v < h; v++) {
      let k = ((v + y) * width + x) * 4 + 3;
      for (let u = 0; u < w; u++, k += 4) {
        if (data[k] < 255) opaque = false;
        if (data[k] < threshold) continue;
        left = Math.min(left, u);
        right = Math.max(right, u);
        top = Math.min(top, v);
        bottom = v;
      }
    }
    const f = {index:i, x, y, bounds:null, touchesEdge:false, dx:0, dy:0};
    frames.push(f);
    if (bottom < 0) { empty++; continue; }
    f.bounds = {left, top, width:right-left+1, height:bottom-top+1};
    f.touchesEdge = !left || !top || right === w-1 || bottom === h-1;
    if (f.touchesEdge) edge++;
    topLine = Math.min(topLine, bottom+1);
    baseline = Math.max(baseline, bottom+1);
    if (center) f.dx = Math.floor((w - f.bounds.width) / 2) - left;
  }
  for (const f of frames) if (f.bounds)
    f.dy = baseline - f.bounds.top - f.bounds.height;
  return {version:1, cols, rows, cellWidth:w, cellHeight:h, threshold, center,
    baseline, spread:baseline ? baseline-topLine : 0, empty, edge, opaque, frames};
}

// Copy only included pixels to a fresh buffer. Never read across a cell boundary.
function alignGrid(image, report) {
  const {width, data} = image;
  const output = new Uint8ClampedArray(data.length);
  for (const {x,y,bounds:b,dx,dy} of report.frames) {
    if (!b) continue;
    for (let v=0; v<b.height; v++) {
      let k = ((y+b.top+v)*width + x+b.left)*4;
      for (let u=0; u<b.width; u++, k+=4) {
        if (data[k+3] < report.threshold) continue;
        const j = k + (dy*width + dx)*4;
        output[j]=data[k]; output[j+1]=data[k+1];
        output[j+2]=data[k+2]; output[j+3]=data[k+3];
      }
    }
  }
  return output;
}
if (typeof module !== 'undefined') module.exports = {inspectGrid, alignGrid};
