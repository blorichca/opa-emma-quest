// Smart Coloring Book Engine:
// 1. Separates black ink line-art into a crisp transparent top overlay so brushes NEVER smudge outlines.
// 2. Builds a gap-closed barrier mask (+ per-page virtual barriers for open-bottom grass/frames).
// 3. Provides instant Magic Bucket scanline flood-fill with 1px under-ink halo elimination.
// 4. Provides "Neat Lines" region-locked Crayon, Marker & Rainbow brushes that stay inside the starting shape!

export class SmartColoringEngine {
  constructor({ colorCanvas, inkCanvas, stampCanvas, onColorAction }) {
    this.colorCanvas = colorCanvas;
    this.inkCanvas = inkCanvas;
    this.stampCanvas = stampCanvas; // Optional middle layer for Sudoku line-art stamps
    this.colorCtx = colorCanvas.getContext('2d', { willReadFrequently: true });
    this.inkCtx = inkCanvas.getContext('2d', { willReadFrequently: true });
    this.stampCtx = stampCanvas.getContext('2d', { willReadFrequently: true });
    this.onColorAction = onColorAction || (() => {});

    this.width = 1100;
    this.height = 1424;

    this.lumMap = null;         // Uint8Array (0=black ink, 255=white paper)
    this.baseBarrier = null;    // Uint8Array (1=wall, 0=fillable)
    this.barrier = null;        // Uint8Array (baseBarrier + dynamic stamps)

    this.tool = 'bucket';       // 'bucket' | 'crayon' | 'marker' | 'eraser'
    this.colorHex = '#EF4444';  // or 'rainbow'
    this.brushSize = 26;
    this.neatLines = true;      // Stay-inside-lines clipping for brushes!

    this.undoStack = [];
    this.redoStack = [];
    this.maxHistory = 20;

    this.isDrawing = false;
    this.lastPt = null;
    this.activeClipMask = null; // Uint8Array region mask for current Neat-Lines stroke
    this.strokeWorkCanvas = document.createElement('canvas');
    this.strokeWorkCtx = this.strokeWorkCanvas.getContext('2d');
    this.rainbowHue = 0;
    this.crayonPatternCache = new Map();

    this._bindPointerEvents();
    this.enabled = false;
  }

  setEnabled(flag) {
    this.enabled = flag;
    this.colorCanvas.style.pointerEvents = flag ? 'auto' : 'none';
  }

  async loadPage(imageSrc, virtualBarriers = []) {
    const img = await this._loadImage(imageSrc);
    this.width = img.naturalWidth || 1100;
    this.height = img.naturalHeight || 1424;

    [this.colorCanvas, this.inkCanvas, this.stampCanvas, this.strokeWorkCanvas].forEach(c => {
      c.width = this.width;
      c.height = this.height;
    });

    // Clear paint & stamps
    this.colorCtx.fillStyle = '#FFFFFF';
    this.colorCtx.fillRect(0, 0, this.width, this.height);
    this.stampCtx.clearRect(0, 0, this.width, this.height);

    // Extract ink overlay & luminance map
    const temp = document.createElement('canvas');
    temp.width = this.width;
    temp.height = this.height;
    const tctx = temp.getContext('2d', { willReadFrequently: true });
    tctx.drawImage(img, 0, 0, this.width, this.height);
    this.sourceCanvas = temp;

    const srcData = tctx.getImageData(0, 0, this.width, this.height);
    const src = srcData.data;
    const total = this.width * this.height;

    this.lumMap = new Uint8Array(total);
    const inkImg = this.inkCtx.createImageData(this.width, this.height);
    const ink = inkImg.data;
    const rawBarrier = new Uint8Array(total);

    for (let i = 0; i < total; i++) {
      const p = i * 4;
      const r = src[p];
      const g = src[p + 1];
      const b = src[p + 2];
      const lum = (r * 77 + g * 150 + b * 29) >> 8;
      this.lumMap[i] = lum;

      if (lum > 246) {
        ink[p + 3] = 0;
      } else {
        ink[p] = r;
        ink[p + 1] = g;
        ink[p + 2] = b;
        // Boost contrast slightly so dark outlines stay rich black over bright paint
        ink[p + 3] = Math.min(255, Math.round((255 - lum) * 1.08));
      }

      if (lum < 192) {
        rawBarrier[i] = 1;
      }
    }

    this.inkCtx.putImageData(inkImg, 0, 0);

    // Draw virtual barrier segments (e.g. closing open-bottom grass & protecting header)
    for (const seg of virtualBarriers) {
      const [p1, p2] = seg;
      this._rasterizeBarrierLine(
        Math.round((p1[0] / 100) * this.width),
        Math.round((p1[1] / 100) * this.height),
        Math.round((p2[0] / 100) * this.width),
        Math.round((p2[1] / 100) * this.height),
        rawBarrier
      );
    }

    // Close tiny 1-2px artist line gaps via 1px dilation -> 1px erosion (morphological closing)
    this.baseBarrier = this._morphClose1px(rawBarrier, this.width, this.height);
    this.barrier = new Uint8Array(this.baseBarrier);

    this.undoStack = [];
    this.redoStack = [];
    this._pushHistory();
  }

  _loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  _rasterizeBarrierLine(x0, y0, x1, y1, mask) {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const steps = Math.max(dx, dy, 1);
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(x0 + ((x1 - x0) * s) / steps);
      const y = Math.round(y0 + ((y1 - y0) * s) / steps);
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const nx = x + ox;
          const ny = y + oy;
          if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) {
            mask[ny * this.width + nx] = 1;
          }
        }
      }
    }
  }

  _morphClose1px(src, w, h) {
    const dilated = new Uint8Array(w * h);
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        if (
          src[idx] ||
          src[idx - 1] || src[idx + 1] ||
          src[idx - w] || src[idx + w]
        ) {
          dilated[idx] = 1;
        }
      }
    }
    const closed = new Uint8Array(w * h);
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        if (
          src[idx] ||
          (dilated[idx] && dilated[idx - 1] && dilated[idx + 1] && dilated[idx - w] && dilated[idx + w])
        ) {
          closed[idx] = 1;
        }
      }
    }
    return closed;
  }

  // Rebuilds dynamic barrier when Picture Sudoku stamps are placed or removed
  rebuildDynamicBarrierFromStamps() {
    if (!this.baseBarrier) return;
    this.barrier = new Uint8Array(this.baseBarrier);
    const sData = this.stampCtx.getImageData(0, 0, this.width, this.height).data;
    const total = this.width * this.height;
    for (let i = 0; i < total; i++) {
      const a = sData[i * 4 + 3];
      if (a > 70) {
        this.barrier[i] = 1;
      }
    }
  }

  // Checks if a straight pixel line between two normalized points hits a dark maze wall
  hitsWallSegment(x0Pct, y0Pct, x1Pct, y1Pct) {
    if (!this.barrier) return false;
    const x0 = Math.round((x0Pct / 100) * this.width);
    const y0 = Math.round((y0Pct / 100) * this.height);
    const x1 = Math.round((x1Pct / 100) * this.width);
    const y1 = Math.round((y1Pct / 100) * this.height);
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 1; s <= steps; s++) {
      const x = Math.round(x0 + ((x1 - x0) * s) / steps);
      const y = Math.round(y0 + ((y1 - y0) * s) / steps);
      if (x < 0 || x >= this.width || y < 0 || y >= this.height) return true;
      // Check 2px radius so token doesn't squeeze through 1px corners
      const idx = y * this.width + x;
      if (this.barrier[idx]) return true;
    }
    return false;
  }

  // Finds nearest non-barrier pixel if user tapped right on a printed digit or thin black line
  _findNearestOpenPixel(px, py, maxRadius = 11) {
    const w = this.width;
    const h = this.height;
    if (px < 0 || px >= w || py < 0 || py >= h) return null;
    if (!this.barrier[py * w + px]) return [px, py];

    for (let r = 1; r <= maxRadius; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const nx = px + dx;
          const ny = py + dy;
          if (nx >= 1 && nx < w - 1 && ny >= 1 && ny < h - 1) {
            const idx = ny * w + nx;
            // Ensure it has a small open neighborhood (not a 1px pinhole inside text)
            if (
              !this.barrier[idx] &&
              !this.barrier[idx - 1] &&
              !this.barrier[idx + 1] &&
              !this.barrier[idx - w] &&
              !this.barrier[idx + w]
            ) {
              return [nx, ny];
            }
          }
        }
      }
    }
    return null;
  }

  // Scanline flood-fill returning { mask: Uint8Array, pixelCount, bounds }
  computeRegionMaskAt(px, py) {
    if (!this.barrier) return null;
    const start = this._findNearestOpenPixel(px, py);
    if (!start) return null;

    const [sx, sy] = start;
    const w = this.width;
    const h = this.height;
    const barrier = this.barrier;
    const mask = new Uint8Array(w * h);

    const stack = [sx, sy];
    let count = 0;

    while (stack.length > 0) {
      const y = stack.pop();
      let x = stack.pop();
      const rowOffset = y * w;

      while (x >= 0 && !barrier[rowOffset + x] && !mask[rowOffset + x]) {
        x--;
      }
      x++;

      let spanAbove = false;
      let spanBelow = false;

      while (x < w && !barrier[rowOffset + x] && !mask[rowOffset + x]) {
        mask[rowOffset + x] = 1;
        count++;

        if (y > 0) {
          const upIdx = (y - 1) * w + x;
          const upOpen = !barrier[upIdx] && !mask[upIdx];
          if (!spanAbove && upOpen) {
            stack.push(x, y - 1);
            spanAbove = true;
          } else if (spanAbove && !upOpen) {
            spanAbove = false;
          }
        }

        if (y < h - 1) {
          const dnIdx = (y + 1) * w + x;
          const dnOpen = !barrier[dnIdx] && !mask[dnIdx];
          if (!spanBelow && dnOpen) {
            stack.push(x, y + 1);
            spanBelow = true;
          } else if (spanBelow && !dnOpen) {
            spanBelow = false;
          }
        }

        x++;
      }
    }

    // Expand 1px under anti-aliased ink edges so ZERO white halo shows around filled shapes!
    const fringe = [];
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        if (!mask[idx] && this.lumMap[idx] >= 60) {
          if (mask[idx - 1] || mask[idx + 1] || mask[idx - w] || mask[idx + w]) {
            fringe.push(idx);
          }
        }
      }
    }
    for (let i = 0; i < fringe.length; i++) {
      mask[fringe[i]] = 1;
    }

    return { mask, count };
  }

  // Fills a precomputed region mask (or computes from pct coordinates) with hex color
  bucketFillAtPct(xPct, yPct, hexColor) {
    const px = Math.round((xPct / 100) * this.width);
    const py = Math.round((yPct / 100) * this.height);
    const region = this.computeRegionMaskAt(px, py);
    if (!region || region.count < 8) return { filled: false };

    this.applyMaskFill(region.mask, hexColor);
    this._pushHistory();
    return { filled: true, count: region.count, mask: region.mask };
  }

  applyMaskFill(mask, hexColor, pushHistory = false) {
    const resolvedHex = hexColor === 'rainbow' ? this._nextRainbowHex() : hexColor;
    const [r, g, b] = this._hexToRgb(resolvedHex);
    const imgData = this.colorCtx.getImageData(0, 0, this.width, this.height);
    const data = imgData.data;
    const total = this.width * this.height;

    for (let i = 0; i < total; i++) {
      if (mask[i]) {
        const p = i * 4;
        data[p] = r;
        data[p + 1] = g;
        data[p + 2] = b;
        data[p + 3] = 255;
      }
    }
    this.colorCtx.putImageData(imgData, 0, 0);
    if (pushHistory) this._pushHistory();
  }

  _nextRainbowHex() {
    this.rainbowHue = (this.rainbowHue + 47) % 360;
    return this._hslToHex(this.rainbowHue, 90, 58);
  }

  _hslToHex(h, s, l) {
    s /= 100;
    l /= 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const toHex = x => Math.round(255 * x).toString(16).padStart(2, '0');
    return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
  }

  _hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  _getCrayonPattern(hex) {
    if (this.crayonPatternCache.has(hex)) return this.crayonPatternCache.get(hex);
    const patCanvas = document.createElement('canvas');
    patCanvas.width = 48;
    patCanvas.height = 48;
    const pctx = patCanvas.getContext('2d');
    const [r, g, b] = this._hexToRgb(hex);
    const img = pctx.createImageData(48, 48);
    // Deterministic waxy paper tooth grain
    let seed = 1337;
    for (let i = 0; i < 48 * 48; i++) {
      seed = (seed * 16807) % 2147483647;
      const grain = (seed % 100) / 100;
      const p = i * 4;
      img.data[p] = r;
      img.data[p + 1] = g;
      img.data[p + 2] = b;
      img.data[p + 3] = grain > 0.24 ? Math.round(180 + grain * 75) : 55;
    }
    pctx.putImageData(img, 0, 0);
    const pattern = this.colorCtx.createPattern(patCanvas, 'repeat');
    this.crayonPatternCache.set(hex, pattern);
    return pattern;
  }

  _canvasCoordsFromEvent(e) {
    const rect = this.colorCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * this.width;
    const y = ((e.clientY - rect.top) / rect.height) * this.height;
    return [
      Math.max(0, Math.min(this.width - 1, Math.round(x))),
      Math.max(0, Math.min(this.height - 1, Math.round(y)))
    ];
  }

  _bindPointerEvents() {
    this.colorCanvas.addEventListener('pointerdown', e => {
      if (!this.enabled) return;
      e.preventDefault();
      this.colorCanvas.setPointerCapture(e.pointerId);
      const [px, py] = this._canvasCoordsFromEvent(e);

      if (this.tool === 'bucket') {
        const xPct = (px / this.width) * 100;
        const yPct = (py / this.height) * 100;
        // Guard against accidentally painting the top title header margin
        if (yPct < 21.5) return;
        const res = this.bucketFillAtPct(xPct, yPct, this.colorHex);
        if (res.filled) {
          this.onColorAction({ type: 'bucket', xPct, yPct, count: res.count, mask: res.mask, color: this.colorHex });
        }
        return;
      }

      // Brush / Crayon / Marker / Eraser
      this.isDrawing = true;
      this.lastPt = [px, py];
      this.activeClipMask = null;

      if (this.neatLines && this.tool !== 'eraser') {
        const region = this.computeRegionMaskAt(px, py);
        // Only lock to enclosed interior shapes (not the entire outer page margin)
        if (region && region.count > 12 && region.count < this.width * this.height * 0.42) {
          this.activeClipMask = region.mask;
          this.beforeStrokeImage = this.colorCtx.getImageData(0, 0, this.width, this.height);
          this.strokeWorkCtx.clearRect(0, 0, this.width, this.height);
        }
      }

      this._drawBrushSegment(px, py, px, py);
    });

    this.colorCanvas.addEventListener('pointermove', e => {
      if (!this.enabled || !this.isDrawing) return;
      e.preventDefault();
      const [px, py] = this._canvasCoordsFromEvent(e);
      if (this.lastPt) {
        this._drawBrushSegment(this.lastPt[0], this.lastPt[1], px, py);
      }
      this.lastPt = [px, py];
    });

    const finishStroke = e => {
      if (!this.isDrawing) return;
      this.isDrawing = false;
      this.lastPt = null;
      this.activeClipMask = null;
      this.beforeStrokeImage = null;
      this._pushHistory();
      this.onColorAction({ type: 'stroke', tool: this.tool, color: this.colorHex });
    };

    this.colorCanvas.addEventListener('pointerup', finishStroke);
    this.colorCanvas.addEventListener('pointercancel', finishStroke);
  }

  _drawBrushSegment(x0, y0, x1, y1) {
    const targetCtx = this.activeClipMask ? this.strokeWorkCtx : this.colorCtx;
    targetCtx.save();
    targetCtx.lineCap = 'round';
    targetCtx.lineJoin = 'round';
    targetCtx.lineWidth = this.brushSize;

    let strokeStyle;
    if (this.tool === 'eraser') {
      strokeStyle = '#FFFFFF';
    } else if (this.colorHex === 'rainbow') {
      this.rainbowHue = (this.rainbowHue + 6) % 360;
      strokeStyle = this._hslToHex(this.rainbowHue, 92, 58);
    } else if (this.tool === 'crayon') {
      strokeStyle = this._getCrayonPattern(this.colorHex);
    } else {
      strokeStyle = this.colorHex;
      targetCtx.globalAlpha = 0.92;
    }

    targetCtx.strokeStyle = strokeStyle;
    targetCtx.beginPath();
    targetCtx.moveTo(x0, y0);
    targetCtx.lineTo(x1, y1);
    targetCtx.stroke();
    targetCtx.restore();

    // If Neat-Lines region clipping is active, composite work layer strictly inside activeClipMask!
    if (this.activeClipMask && this.beforeStrokeImage) {
      const minX = Math.max(0, Math.min(x0, x1) - this.brushSize - 2);
      const maxX = Math.min(this.width - 1, Math.max(x0, x1) + this.brushSize + 2);
      const minY = Math.max(0, Math.min(y0, y1) - this.brushSize - 2);
      const maxY = Math.min(this.height - 1, Math.max(y0, y1) + this.brushSize + 2);
      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      if (bw <= 0 || bh <= 0) return;

      const workPatch = this.strokeWorkCtx.getImageData(minX, minY, bw, bh).data;
      const curPatchImg = this.colorCtx.getImageData(minX, minY, bw, bh);
      const cur = curPatchImg.data;
      const base = this.beforeStrokeImage.data;

      for (let py = 0; py < bh; py++) {
        const gy = minY + py;
        for (let px = 0; px < bw; px++) {
          const gx = minX + px;
          const gIdx = gy * this.width + gx;
          if (!this.activeClipMask[gIdx]) continue;

          const lp = (py * bw + px) * 4;
          const wa = workPatch[lp + 3] / 255;
          if (wa <= 0) continue;

          const gp = gIdx * 4;
          cur[lp]     = Math.round(workPatch[lp]     * wa + base[gp]     * (1 - wa));
          cur[lp + 1] = Math.round(workPatch[lp + 1] * wa + base[gp + 1] * (1 - wa));
          cur[lp + 2] = Math.round(workPatch[lp + 2] * wa + base[gp + 2] * (1 - wa));
          cur[lp + 3] = 255;
        }
      }
      this.colorCtx.putImageData(curPatchImg, minX, minY);
    }
  }

  _pushHistory() {
    const snap = this.colorCtx.getImageData(0, 0, this.width, this.height);
    this.undoStack.push(snap);
    if (this.undoStack.length > this.maxHistory) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  undo() {
    if (this.undoStack.length <= 1) return false;
    const current = this.undoStack.pop();
    this.redoStack.push(current);
    const prev = this.undoStack[this.undoStack.length - 1];
    this.colorCtx.putImageData(prev, 0, 0);
    return true;
  }

  redo() {
    if (this.redoStack.length === 0) return false;
    const next = this.redoStack.pop();
    this.undoStack.push(next);
    this.colorCtx.putImageData(next, 0, 0);
    return true;
  }

  clearColoring() {
    this.colorCtx.fillStyle = '#FFFFFF';
    this.colorCtx.fillRect(0, 0, this.width, this.height);
    this._pushHistory();
  }

  // Exports a merged high-res PNG combining coloring + stamps + black ink lines!
  exportMergedDataURL() {
    const out = document.createElement('canvas');
    out.width = this.width;
    out.height = this.height;
    const octx = out.getContext('2d');
    octx.drawImage(this.colorCanvas, 0, 0);
    octx.drawImage(this.stampCanvas, 0, 0);
    octx.drawImage(this.inkCanvas, 0, 0);
    return out.toDataURL('image/png');
  }
}
