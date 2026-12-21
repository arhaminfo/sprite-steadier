// Pure analysis for an RGBA image. Coordinates start at the top left.
// A baseline is the edge immediately below the lowest included pixel.
function inspectGrid(image, cols, rows, threshold = 1, center = false, options = {}) {
  const {width, height, data} = image;
  if (![cols, rows, width, height, threshold].every(Number.isSafeInteger)
      || Math.min(cols, rows, width, height, threshold) < 1 || threshold > 255)
    throw Error('Use positive whole numbers and an alpha threshold from 1 to 255.');
  if (cols * rows > 1024) throw Error('Use at most 1,024 cells per sheet.');
  const {marginX=0,marginY=0,gapX=0,gapY=0,extrude=0,mode='sheet'} = options;
  if (![marginX,marginY,gapX,gapY,extrude].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=8192)
      || extrude>8 || !['sheet','row','keep'].includes(mode))
    throw Error('Check margins, gaps and alignment. Edge extrusion must be 0–8 px.');
  const w=(width-2*marginX-(cols-1)*gapX)/cols;
  const h=(height-2*marginY-(rows-1)*gapY)/rows;
  if (!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1)
    throw Error('Grid does not fit. Check the columns, rows, margins and gaps.');
  const outputWidth=(w+2*extrude)*cols, outputHeight=(h+2*extrude)*rows;
  for(const [a,b] of [[width,height],[outputWidth,outputHeight]]) {
    if(a*b>16777216||Math.max(a,b)>8192)throw Error('Sheet exceeds 16,777,216 pixels or 8,192 px per side.');
  }
  if (data.length !== width * height * 4) throw Error('Expected RGBA pixels.');
  const lines=Array(rows).fill(0), frames = [];
  let topLine = h, baseline = 0, empty = 0, edge = 0, opaque = true;
  for (let i = 0; i < cols * rows; i++) {
    const row=Math.floor(i/cols),col=i%cols;
    const x=marginX+col*(w+gapX), y=marginY+row*(h+gapY);
    const outX=extrude+col*(w+2*extrude), outY=extrude+row*(h+2*extrude);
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
    const f = {index:i, row, x, y, outX, outY, bounds:null, touchesEdge:false, dx:0, dy:0};
    frames.push(f);
    if (bottom < 0) { empty++; continue; }
    f.bounds = {left, top, width:right-left+1, height:bottom-top+1};
    f.touchesEdge = !left || !top || right === w-1 || bottom === h-1;
    if (f.touchesEdge) edge++;
    topLine = Math.min(topLine, bottom+1);
    baseline = Math.max(baseline, bottom+1);
    lines[row]=Math.max(lines[row],bottom+1);
    if (center) f.dx = Math.floor((w - f.bounds.width) / 2) - left;
  }
  for (const f of frames) {
    f.target=mode==='keep'?null:mode==='row'?lines[f.row]:baseline;
    if(f.bounds && f.target)f.dy=f.target-f.bounds.top-f.bounds.height;
  }
  return {version:2, sourceWidth:width,sourceHeight:height,outputWidth,outputHeight,
    marginX,marginY,gapX,gapY,extrude,mode, cols, rows, cellWidth:w, cellHeight:h, threshold, center,
    baseline, spread:baseline ? baseline-topLine : 0, empty, edge, opaque, frames};
}

// Copy only included pixels to a fresh buffer. Never read across a cell boundary.
function alignGrid(image, report) {
  const {width, data} = image;
  const {outputWidth:stride,outputHeight,extrude:e,cellWidth:w,cellHeight:h}=report;
  if(width!==report.sourceWidth||image.height!==report.sourceHeight)
    throw Error('Use the report from the same source image.');
  const output = new Uint8ClampedArray(stride*outputHeight*4);
  for (const {x,y,outX,outY,bounds:b,dx,dy} of report.frames) {
    if (!b) continue;
    for (let v=0; v<b.height; v++) {
      let k = ((y+b.top+v)*width + x+b.left)*4;
      for (let u=0; u<b.width; u++, k+=4) {
        if (data[k+3] < report.threshold) continue;
        const j=((outY+b.top+v+dy)*stride+outX+b.left+u+dx)*4;
        output[j]=data[k]; output[j+1]=data[k+1];
        output[j+2]=data[k+2]; output[j+3]=data[k+3];
      }
    }
  }
  // Extend the outer texels within each cell's own gutter, including corners.
  if(e)for(const {outX:x,outY:y} of report.frames){
    for(let v=0;v<h;v++){
      const first=((y+v)*stride+x)*4, last=first+(w-1)*4;
      for(let i=1;i<=e;i++){
        output.copyWithin(first-4*i,first,first+4);
        output.copyWithin(last+4*i,last,last+4);
      }
    }
    const start=(y*stride+x-e)*4, end=start+4*(h-1)*stride, n=(w+2*e)*4;
    for(let i=1;i<=e;i++){
      output.copyWithin(start-i*stride*4,start,start+n);
      output.copyWithin(end+i*stride*4,end,end+n);
    }
  }
  return output;
}
if (typeof module !== 'undefined') module.exports = {inspectGrid, alignGrid};
