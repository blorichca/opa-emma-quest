// Mobile Video-Game Mini-Game Controller: Thumb-zone arcade docks, sparkle trails, combos & big touch targets!

import { sound } from './soundBuddy.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

export class ActivityGameController {
  constructor({ overlayContainer, dockContainer, coloringEngine, fxEngine, onProgress, onHit, onMiss, onComplete }) {
    this.overlay = overlayContainer;
    this.dock = dockContainer;
    this.coloring = coloringEngine;
    this.fx = fxEngine;
    this.onProgress = onProgress;
    this.onHit = onHit;
    this.onMiss = onMiss;
    this.onComplete = onComplete;

    this.activity = null;
    this.mode = 'play';
    this.completed = false;
    this.mistakes = 0;
    this.combo = 0;
    this.cleanupFns = [];
  }

  destroy() {
    this.cleanupFns.forEach(fn => fn());
    this.cleanupFns = [];
    this.overlay.innerHTML = '';
    this.dock.innerHTML = '';
    this._onFreeColorEvt = null;
  }

  setMode(mode) {
    this.mode = mode;
    if (!this.activity) return;

    if (mode === 'color') {
      this.overlay.style.pointerEvents = 'none';
      this.overlay.classList.add('dim-for-coloring');
      this.coloring.setEnabled(true);
    } else {
      this.overlay.classList.remove('dim-for-coloring');
      if (this.activity.type === 'free-coloring') {
        this.overlay.style.pointerEvents = 'none';
        this.coloring.setEnabled(true);
      } else {
        this.overlay.style.pointerEvents = 'auto';
        this.coloring.setEnabled(false);
      }
    }
  }

  loadActivity(activity) {
    this.destroy();
    this.activity = activity;
    this.completed = false;
    this.mistakes = 0;
    this.combo = 0;

    switch (activity.type) {
      case 'trace-paths':
        this._setupTracePaths(activity);
        break;
      case 'match-lines':
        this._setupMatchLines(activity);
        break;
      case 'spot-different':
        this._setupSpotDifferent(activity);
        break;
      case 'count-boxes':
        this._setupCountBoxes(activity);
        break;
      case 'free-coloring':
        this._setupFreeColoring(activity);
        break;
      case 'maze':
        this._setupMaze(activity);
        break;
      case 'sort-buckets':
        this._setupSortBuckets(activity);
        break;
      case 'color-by-key':
        this._setupColorByKey(activity, false);
        break;
      case 'color-by-sum':
        this._setupColorByKey(activity, true);
        break;
      case 'picture-sudoku':
        this._setupPictureSudoku(activity);
        break;
    }

    this.setMode(activity.defaultMode || 'play');
  }

  notifyColorAction(evt) {
    if (this._onFreeColorEvt) {
      this._onFreeColorEvt(evt);
    }
  }

  _pctToClient(xPct, yPct) {
    const rect = this.overlay.getBoundingClientRect();
    return [
      rect.left + (xPct / 100) * rect.width,
      rect.top + (yPct / 100) * rect.height
    ];
  }

  _pctCoords(e) {
    const rect = this.overlay.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    return [Math.max(0, Math.min(100, x)), Math.max(0, Math.min(100, y))];
  }

  _scoreHit(xPct, yPct, color = '#FACC15', basePts = 100, cheer = 'Awesome!') {
    this.combo++;
    const pts = basePts + (this.combo - 1) * 25;
    sound.playComboHit(this.combo);
    const [cx, cy] = this._pctToClient(xPct, yPct);
    const label = this.combo >= 3 ? `+${pts} 🔥x${this.combo}` : `+${pts} ⭐`;
    this.fx.burstAtClient(cx, cy, { count: 24, color, scoreText: label });
    this.onHit({ pts, combo: this.combo, cheer });
  }

  _recordMiss(hintMsg) {
    this.combo = 0;
    this.mistakes++;
    sound.playGentleOops();
    this.onMiss({ hint: hintMsg });
  }

  _markDoneOnce() {
    if (this.completed) return;
    this.completed = true;
    const stars = this.mistakes <= 2 ? 3 : 2;
    sound.playFanfare();
    this.fx.confettiShower();
    this.onComplete({ activity: this.activity, stars, mistakes: this.mistakes });
  }

  // =========================================================================
  // 1. TRACE PATHS (Stage 1: Follow the Path)
  // =========================================================================
  _setupTracePaths(act) {
    const svg = svgEl('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'game-svg' });
    this.overlay.appendChild(svg);

    const state = act.paths.map(p => ({ ...p, progressIdx: 0, done: false }));

    this.dock.innerHTML = `
      <div class="arcade-dock-msg">
        <span>✨ Drag each glowing orb home!</span>
        <button class="arcade-pill-btn" id="reset-trace">↺ Replay</button>
      </div>
    `;

    const pathEls = new Map();
    let activePath = null;

    const polyStr = (pts, upTo) => pts.slice(0, upTo + 1).map(pt => `${pt[0]},${pt[1]}`).join(' ');

    state.forEach(p => {
      const g = svgEl('g');
      const bgLine = svgEl('polyline', {
        points: polyStr(p.points, p.points.length - 1),
        fill: 'none',
        stroke: p.color,
        'stroke-width': '2.8',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        opacity: '0.2'
      });

      const fgLine = svgEl('polyline', {
        points: `${p.points[0][0]},${p.points[0][1]}`,
        fill: 'none',
        stroke: p.color,
        'stroke-width': '2.2',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      });

      const last = p.points[p.points.length - 1];
      const goalRing = svgEl('circle', {
        cx: last[0], cy: last[1], r: '2.5',
        fill: '#FFFFFF', stroke: p.color, 'stroke-width': '0.8', 'stroke-dasharray': '1.2 0.8'
      });

      const handle = svgEl('circle', {
        cx: p.points[0][0], cy: p.points[0][1], r: '3.2',
        fill: p.color, stroke: '#FFFFFF', 'stroke-width': '1.0',
        class: 'pulse-dot'
      });

      g.append(bgLine, fgLine, goalRing, handle);
      svg.appendChild(g);
      pathEls.set(p.id, { fgLine, handle });
    });

    const syncProg = () => {
      const done = state.filter(s => s.done).length;
      this.onProgress(done, state.length);
      if (done === state.length) this._markDoneOnce();
    };
    syncProg();

    const onDown = e => {
      if (this.mode !== 'play') return;
      const [x, y] = this._pctCoords(e);
      let best = null;
      let bestD = 9.0;
      for (const p of state) {
        if (p.done) continue;
        const cur = p.points[p.progressIdx];
        const d = Math.hypot(x - cur[0], y - cur[1]);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      if (best) {
        e.preventDefault();
        this.overlay.setPointerCapture(e.pointerId);
        activePath = best;
        sound.playPop(480);
      }
    };

    const onMove = e => {
      if (!activePath || this.mode !== 'play') return;
      e.preventDefault();
      const [x, y] = this._pctCoords(e);
      this.fx.trailAtClient(e.clientX, e.clientY, activePath.color);

      const p = activePath;
      const els = pathEls.get(p.id);
      let stepped = false;

      while (p.progressIdx < p.points.length - 1) {
        const nextPt = p.points[p.progressIdx + 1];
        if (Math.hypot(x - nextPt[0], y - nextPt[1]) < 6.8) {
          p.progressIdx++;
          stepped = true;
        } else {
          break;
        }
      }

      const cur = p.points[p.progressIdx];
      let s = polyStr(p.points, p.progressIdx);
      if (p.progressIdx < p.points.length - 1 && Math.hypot(x - cur[0], y - cur[1]) < 9.5) {
        s += ` ${x.toFixed(1)},${y.toFixed(1)}`;
        els.handle.setAttribute('cx', x.toFixed(1));
        els.handle.setAttribute('cy', y.toFixed(1));
      } else {
        els.handle.setAttribute('cx', cur[0]);
        els.handle.setAttribute('cy', cur[1]);
      }
      els.fgLine.setAttribute('points', s);

      if (stepped && p.progressIdx < p.points.length - 1) {
        sound.playPop(480 + p.progressIdx * 30);
      }

      if (p.progressIdx === p.points.length - 1) {
        p.done = true;
        const endPt = p.points[p.points.length - 1];
        els.fgLine.setAttribute('points', polyStr(p.points, p.points.length - 1));
        els.handle.setAttribute('cx', endPt[0]);
        els.handle.setAttribute('cy', endPt[1]);
        els.handle.setAttribute('fill', '#22C55E');
        els.handle.classList.remove('pulse-dot');
        this._scoreHit(endPt[0], endPt[1], p.color, 100, `Woohoo! ${p.label} made it!`);
        activePath = null;
        syncProg();
      }
    };

    const onUp = () => {
      if (activePath && !activePath.done) {
        const els = pathEls.get(activePath.id);
        const cur = activePath.points[activePath.progressIdx];
        els.fgLine.setAttribute('points', polyStr(activePath.points, activePath.progressIdx));
        els.handle.setAttribute('cx', cur[0]);
        els.handle.setAttribute('cy', cur[1]);
      }
      activePath = null;
    };

    this.overlay.addEventListener('pointerdown', onDown);
    this.overlay.addEventListener('pointermove', onMove);
    this.overlay.addEventListener('pointerup', onUp);
    this.overlay.addEventListener('pointercancel', onUp);
    this.cleanupFns.push(() => {
      this.overlay.removeEventListener('pointerdown', onDown);
      this.overlay.removeEventListener('pointermove', onMove);
      this.overlay.removeEventListener('pointerup', onUp);
      this.overlay.removeEventListener('pointercancel', onUp);
    });

    this.dock.querySelector('#reset-trace')?.addEventListener('click', () => this.loadActivity(act));
  }

  // =========================================================================
  // 2. MATCHING TWINS (Stage 2)
  // =========================================================================
  _setupMatchLines(act) {
    const svg = svgEl('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'game-svg' });
    this.overlay.appendChild(svg);

    const matched = new Set();
    let selectedLeft = null;
    let dragging = false;

    this.dock.innerHTML = `
      <div class="arcade-dock-msg">
        <span>⚡ Drag or tap from a left picture to its matching twin!</span>
      </div>
    `;

    const linesG = svgEl('g');
    const dragLine = svgEl('line', {
      x1: 0, y1: 0, x2: 0, y2: 0,
      stroke: '#FACC15', 'stroke-width': '1.8', 'stroke-dasharray': '2 1.2',
      'stroke-linecap': 'round', visibility: 'hidden'
    });
    const dotsG = svgEl('g');
    svg.append(linesG, dragLine, dotsG);

    const leftEls = new Map();
    const rightEls = new Map();

    act.leftNodes.forEach(n => {
      const c = svgEl('circle', {
        cx: n.x, cy: n.y, r: '2.7',
        fill: '#FFFFFF', stroke: n.color, 'stroke-width': '1.0', class: 'pulse-dot'
      });
      dotsG.appendChild(c);
      leftEls.set(n.id, c);
    });

    act.rightNodes.forEach(n => {
      const c = svgEl('circle', {
        cx: n.x, cy: n.y, r: '2.7',
        fill: '#FFFFFF', stroke: '#6366F1', 'stroke-width': '1.0'
      });
      dotsG.appendChild(c);
      rightEls.set(n.id, c);
    });

    this.onProgress(0, act.leftNodes.length);

    const findLeft = (x, y) =>
      act.leftNodes.find(n => !matched.has(n.id) && (Math.hypot(x - n.x, y - n.y) < 6.2 || Math.hypot(x - n.iconX, y - n.iconY) < 7.5));
    const findRight = (x, y) =>
      act.rightNodes.find(n => !matched.has(n.id) && (Math.hypot(x - n.x, y - n.y) < 6.2 || Math.hypot(x - n.iconX, y - n.iconY) < 7.5));

    const tryPair = (lNode, rNode) => {
      dragLine.setAttribute('visibility', 'hidden');
      if (lNode.match === rNode.id) {
        matched.add(lNode.id);
        linesG.appendChild(svgEl('line', {
          x1: lNode.x, y1: lNode.y, x2: rNode.x, y2: rNode.y,
          stroke: lNode.color, 'stroke-width': '2.1', 'stroke-linecap': 'round'
        }));
        const lEl = leftEls.get(lNode.id);
        const rEl = rightEls.get(rNode.id);
        lEl.setAttribute('fill', lNode.color);
        lEl.classList.remove('pulse-dot');
        rEl.setAttribute('fill', lNode.color);
        rEl.setAttribute('stroke', lNode.color);

        selectedLeft = null;
        this._scoreHit(rNode.x, rNode.y, lNode.color, 100, `Twin ${lNode.label}s matched!`);
        this.onProgress(matched.size, act.leftNodes.length);
        if (matched.size === act.leftNodes.length) this._markDoneOnce();
      } else {
        selectedLeft = null;
        this._recordMiss(`Find the twin that looks just like the ${lNode.label}!`);
      }
    };

    const onDown = e => {
      if (this.mode !== 'play') return;
      const [x, y] = this._pctCoords(e);
      const lHit = findLeft(x, y);
      if (lHit) {
        e.preventDefault();
        this.overlay.setPointerCapture(e.pointerId);
        selectedLeft = lHit;
        dragging = true;
        dragLine.setAttribute('x1', lHit.x);
        dragLine.setAttribute('y1', lHit.y);
        dragLine.setAttribute('x2', x);
        dragLine.setAttribute('y2', y);
        dragLine.setAttribute('stroke', lHit.color);
        dragLine.setAttribute('visibility', 'visible');
        sound.playPop(540);
        return;
      }
      const rHit = findRight(x, y);
      if (rHit && selectedLeft) {
        e.preventDefault();
        tryPair(selectedLeft, rHit);
      }
    };

    const onMove = e => {
      if (!dragging || !selectedLeft) return;
      const [x, y] = this._pctCoords(e);
      dragLine.setAttribute('x2', x);
      dragLine.setAttribute('y2', y);
      this.fx.trailAtClient(e.clientX, e.clientY, selectedLeft.color);
    };

    const onUp = e => {
      if (!dragging || !selectedLeft) return;
      dragging = false;
      const [x, y] = this._pctCoords(e);
      const rHit = findRight(x, y);
      if (rHit) tryPair(selectedLeft, rHit);
      else dragLine.setAttribute('visibility', 'hidden');
    };

    this.overlay.addEventListener('pointerdown', onDown);
    this.overlay.addEventListener('pointermove', onMove);
    this.overlay.addEventListener('pointerup', onUp);
    this.cleanupFns.push(() => {
      this.overlay.removeEventListener('pointerdown', onDown);
      this.overlay.removeEventListener('pointermove', onMove);
      this.overlay.removeEventListener('pointerup', onUp);
    });
  }

  // =========================================================================
  // 3. SPOT THE ODD ONE (Stage 3)
  // =========================================================================
  _setupSpotDifferent(act) {
    const svg = svgEl('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'game-svg' });
    this.overlay.appendChild(svg);

    const solved = new Set();
    this.dock.innerHTML = `
      <div class="arcade-dock-msg">
        <span>🕵️‍♀️ Tap the sneaky different picture in each row!</span>
      </div>
    `;
    this.onProgress(0, act.rows.length);

    act.rows.forEach((row, rIdx) => {
      row.cols.forEach((cx, cIdx) => {
        const btn = document.createElement('button');
        btn.className = 'spot-target-btn';
        btn.style.left = `${cx - row.rx}%`;
        btn.style.top = `${row.y - row.ry}%`;
        btn.style.width = `${row.rx * 2}%`;
        btn.style.height = `${row.ry * 2}%`;
        btn.setAttribute('aria-label', `Row ${rIdx + 1} Item ${cIdx + 1}`);

        btn.addEventListener('click', () => {
          if (solved.has(row.id)) return;
          if (cIdx === row.answerCol) {
            solved.add(row.id);
            svg.appendChild(svgEl('ellipse', {
              cx, cy: row.y, rx: row.rx + 0.5, ry: row.ry + 0.6,
              fill: 'rgba(34, 197, 94, 0.18)', stroke: '#16A34A', 'stroke-width': '1.4',
              class: 'drawn-circle'
            }));
            this._scoreHit(cx, row.y, '#22C55E', 100, 'BINGO! Eagle eyes!');
            this.onProgress(solved.size, act.rows.length);
            if (solved.size === act.rows.length) this._markDoneOnce();
          } else {
            btn.classList.remove('gentle-shake');
            void btn.offsetWidth;
            btn.classList.add('gentle-shake');
            this._recordMiss(row.hint);
          }
        });

        this.overlay.appendChild(btn);
      });
    });
  }

  // =========================================================================
  // 4. COUNT THE TOYS — WITH THUMB-ZONE ARCADE NUMBER BUTTONS! (Stage 4)
  // =========================================================================
  _setupCountBoxes(act) {
    const solved = new Set();
    let activeGroup = act.groups[0];
    const boxEls = new Map();

    const highlightActiveBox = () => {
      boxEls.forEach((btn, id) => {
        btn.classList.toggle('focused', activeGroup && activeGroup.id === id && !solved.has(id));
      });
      renderThumbNumPad();
    };

    const renderThumbNumPad = () => {
      if (!activeGroup || solved.size === act.groups.length) {
        this.dock.innerHTML = `<div class="arcade-dock-msg"><span>🎉 All toy groups counted!</span></div>`;
        return;
      }
      this.dock.innerHTML = `
        <div class="thumb-numpad-bar">
          <span class="numpad-prompt">How many <strong>${activeGroup.label}</strong>?</span>
          <div class="thumb-num-row">
            ${[1, 2, 3, 4, 5, 6].map(n => `<button class="arcade-num-btn" data-num="${n}">${n}</button>`).join('')}
          </div>
        </div>
      `;
      this.dock.querySelectorAll('.arcade-num-btn').forEach(nBtn => {
        nBtn.addEventListener('click', () => {
          if (!activeGroup || solved.has(activeGroup.id)) return;
          const n = Number(nBtn.dataset.num);
          const boxBtn = boxEls.get(activeGroup.id);
          if (n === activeGroup.answer) {
            solved.add(activeGroup.id);
            boxBtn.classList.remove('focused');
            boxBtn.classList.add('solved');
            boxBtn.innerHTML = `<span class="box-answer">${n}</span>`;
            this._scoreHit(activeGroup.box.x, activeGroup.box.y, '#22C55E', 100, `Yes! ${n} ${activeGroup.label}!`);
            this.onProgress(solved.size, act.groups.length);

            if (solved.size === act.groups.length) {
              this._markDoneOnce();
            } else {
              // Auto-advance cursor to next unsolved toy group!
              activeGroup = act.groups.find(g => !solved.has(g.id)) || null;
              highlightActiveBox();
            }
          } else {
            nBtn.classList.add('wrong');
            this._recordMiss(`Tap each of the ${activeGroup.label} above to count them out loud!`);
          }
        });
      });
    };

    act.groups.forEach(group => {
      const counted = new Set();
      let counter = 0;

      group.items.forEach((pt, idx) => {
        const toyBtn = document.createElement('button');
        toyBtn.className = 'toy-count-hotspot';
        toyBtn.style.left = `${pt[0] - 4.8}%`;
        toyBtn.style.top = `${pt[1] - 4.2}%`;
        toyBtn.style.width = '9.6%';
        toyBtn.style.height = '8.4%';

        toyBtn.addEventListener('click', e => {
          e.stopPropagation();
          if (!solved.has(group.id)) {
            activeGroup = group;
            highlightActiveBox();
          }
          if (!counted.has(idx)) {
            counted.add(idx);
            counter = counted.size;
          } else {
            counter = (counter % group.items.length) + 1;
          }
          toyBtn.dataset.count = String(counter);
          toyBtn.classList.remove('counted-pop');
          void toyBtn.offsetWidth;
          toyBtn.classList.add('counted-pop');
          sound.playPop(460 + counter * 55);
          sound.speak(String(counter));
          this.fx.burstAtClient(e.clientX, e.clientY, { count: 8, color: '#A855F7' });
        });

        this.overlay.appendChild(toyBtn);
      });

      const boxBtn = document.createElement('button');
      boxBtn.className = 'number-answer-box';
      boxBtn.style.left = `${group.box.x - group.box.w / 2}%`;
      boxBtn.style.top = `${group.box.y - group.box.h / 2}%`;
      boxBtn.style.width = `${group.box.w}%`;
      boxBtn.style.height = `${group.box.h}%`;
      boxBtn.innerHTML = `<span class="box-placeholder">?</span>`;

      boxBtn.addEventListener('click', e => {
        e.stopPropagation();
        if (solved.has(group.id)) return;
        activeGroup = group;
        sound.playPop(540);
        highlightActiveBox();
      });

      this.overlay.appendChild(boxBtn);
      boxEls.set(group.id, boxBtn);
    });

    this.onProgress(0, act.groups.length);
    highlightActiveBox();
  }

  // =========================================================================
  // 5. MAGIC PAINT STUDIO (Stage 5 & Art Pad)
  // =========================================================================
  _setupFreeColoring(act) {
    let touches = 0;
    const goal = act.goalRegions || 5;
    this.onProgress(0, goal);

    const renderBar = () => {
      this.dock.innerHTML = `
        <div class="arcade-dock-msg">
          <span>🎨 Colored <strong>${touches}</strong> spots!</span>
          <button class="arcade-finish-btn" id="finish-paint-btn">🌟 Claim Stars!</button>
        </div>
      `;
      this.dock.querySelector('#finish-paint-btn')?.addEventListener('click', () => {
        if (touches < 1) {
          this._recordMiss('Splash at least one bright color onto the picture first!');
          return;
        }
        this.onProgress(goal, goal);
        this._markDoneOnce();
      });
    };
    renderBar();

    this._onFreeColorEvt = evt => {
      touches++;
      if (evt.xPct && evt.yPct) {
        const [cx, cy] = this._pctToClient(evt.xPct, evt.yPct);
        this.fx.burstAtClient(cx, cy, { count: 16, color: evt.color === 'rainbow' ? '#FACC15' : evt.color, scoreText: '+50 🎨' });
      }
      this.onHit({ pts: 50, combo: Math.min(touches, 5), cheer: 'So colorful! Keep painting or tap Claim Stars!' });
      this.onProgress(Math.min(touches, goal), goal);
      renderBar();
    };
  }

  // =========================================================================
  // 6. BACKPACK MAZE DASH (Stage 6)
  // =========================================================================
  _setupMaze(act) {
    const svg = svgEl('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'game-svg' });
    this.overlay.appendChild(svg);

    let trail = [[act.start.x, act.start.y]];
    let curPos = [act.start.x, act.start.y];
    let dragging = false;

    this.dock.innerHTML = `
      <div class="arcade-dock-msg">
        <span>☄️ Steer the glowing Comet Star to the backpack!</span>
        <button class="arcade-pill-btn" id="reset-maze">↺ Reset</button>
      </div>
    `;

    const goalHalo = svgEl('circle', {
      cx: act.goal.x, cy: act.goal.y, r: act.goal.r,
      fill: 'rgba(250, 204, 21, 0.28)', stroke: '#F59E0B', 'stroke-width': '1.0',
      'stroke-dasharray': '1.6 1', class: 'pulse-dot'
    });

    const trailPoly = svgEl('polyline', {
      points: `${curPos[0]},${curPos[1]}`,
      fill: 'none', stroke: '#8B5CF6', 'stroke-width': '2.4',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    });

    const runner = svgEl('circle', {
      cx: curPos[0], cy: curPos[1], r: '3.2',
      fill: '#FACC15', stroke: '#7C3AED', 'stroke-width': '1.1',
      class: 'pulse-dot'
    });

    svg.append(goalHalo, trailPoly, runner);
    this.onProgress(0, 1);

    const sync = () => {
      runner.setAttribute('cx', curPos[0].toFixed(2));
      runner.setAttribute('cy', curPos[1].toFixed(2));
      trailPoly.setAttribute('points', trail.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '));
    };

    const stepToward = (tx, ty, clientX, clientY) => {
      if (this.completed) return;
      tx = Math.max(act.bounds.minX, Math.min(act.bounds.maxX, tx));
      ty = Math.max(act.bounds.minY, Math.min(act.bounds.maxY, ty));

      const dx = tx - curPos[0];
      const dy = ty - curPos[1];
      const dist = Math.hypot(dx, dy);
      if (dist < 0.2) return;

      const steps = Math.min(18, Math.ceil(dist / 1.0));
      const sx = dx / steps;
      const sy = dy / steps;
      let moved = false;

      for (let i = 0; i < steps; i++) {
        const nx = curPos[0] + sx;
        const ny = curPos[1] + sy;

        if (!this.coloring.hitsWallSegment(curPos[0], curPos[1], nx, ny)) {
          curPos = [nx, ny];
          moved = true;
        } else if (!this.coloring.hitsWallSegment(curPos[0], curPos[1], nx, curPos[1])) {
          curPos = [nx, curPos[1]];
          moved = true;
        } else if (!this.coloring.hitsWallSegment(curPos[0], curPos[1], curPos[0], ny)) {
          curPos = [curPos[0], ny];
          moved = true;
        } else {
          break;
        }

        const last = trail[trail.length - 1];
        if (Math.hypot(curPos[0] - last[0], curPos[1] - last[1]) >= 0.9) {
          trail.push([curPos[0], curPos[1]]);
        }

        if (Math.hypot(curPos[0] - act.goal.x, curPos[1] - act.goal.y) <= act.goal.r) {
          trail.push([act.goal.x, act.goal.y]);
          curPos = [act.goal.x, act.goal.y];
          sync();
          runner.setAttribute('fill', '#22C55E');
          this._scoreHit(act.goal.x, act.goal.y, '#22C55E', 250, 'BACKPACK FOUND! Maze Master!');
          this.onProgress(1, 1);
          this._markDoneOnce();
          return;
        }
      }

      if (moved) {
        this.fx.trailAtClient(clientX, clientY, '#FACC15');
        sync();
      }
    };

    const onDown = e => {
      if (this.mode !== 'play' || this.completed) return;
      const [x, y] = this._pctCoords(e);
      if (Math.hypot(x - curPos[0], y - curPos[1]) < 10.5) {
        e.preventDefault();
        this.overlay.setPointerCapture(e.pointerId);
        dragging = true;
        sound.playPop(560);
      }
    };

    const onMove = e => {
      if (!dragging || this.mode !== 'play') return;
      e.preventDefault();
      const [x, y] = this._pctCoords(e);
      stepToward(x, y, e.clientX, e.clientY);
    };

    const onUp = () => { dragging = false; };

    this.overlay.addEventListener('pointerdown', onDown);
    this.overlay.addEventListener('pointermove', onMove);
    this.overlay.addEventListener('pointerup', onUp);
    this.overlay.addEventListener('pointercancel', onUp);
    this.cleanupFns.push(() => {
      this.overlay.removeEventListener('pointerdown', onDown);
      this.overlay.removeEventListener('pointermove', onMove);
      this.overlay.removeEventListener('pointerup', onUp);
      this.overlay.removeEventListener('pointercancel', onUp);
    });

    this.dock.querySelector('#reset-maze')?.addEventListener('click', () => this.loadActivity(act));
  }

  // =========================================================================
  // 7. SUPER SORTER BLITZ (Stage 7)
  // =========================================================================
  _setupSortBuckets(act) {
    const svg = svgEl('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'game-svg' });
    this.overlay.appendChild(svg);

    const sorted = new Set();
    const counts = { toys: 0, fruits: 0, school: 0 };
    let selectedItem = null;
    let dragItem = null;

    this.dock.innerHTML = `
      <div class="arcade-dock-msg">
        <span>🧺 Drag or tap an item, then tap Toys, Fruits, or School!</span>
      </div>
    `;

    const dragLine = svgEl('line', {
      x1: 0, y1: 0, x2: 0, y2: 0,
      stroke: '#8B5CF6', 'stroke-width': '1.6', 'stroke-dasharray': '1.8 1', visibility: 'hidden'
    });
    svg.appendChild(dragLine);

    const bucketEls = new Map();
    const itemEls = new Map();

    const syncProg = () => {
      this.onProgress(sorted.size, act.items.length);
      act.buckets.forEach(b => {
        const badge = bucketEls.get(b.id)?.querySelector('.bucket-counter');
        if (badge) badge.textContent = `${counts[b.id]}/4`;
      });
      if (sorted.size === act.items.length) this._markDoneOnce();
    };

    const assign = (item, bucket) => {
      dragLine.setAttribute('visibility', 'hidden');
      const btn = itemEls.get(item.id);
      if (item.bucket === bucket.id) {
        sorted.add(item.id);
        counts[bucket.id]++;
        btn.classList.remove('selected');
        btn.classList.add('sorted');
        btn.style.borderColor = bucket.color;
        btn.innerHTML = `<span class="sorted-tag" style="background:${bucket.color}">${bucket.label} ✓</span>`;
        selectedItem = null;
        this._scoreHit(bucket.cx, bucket.cy - 4, bucket.color, 100, `${item.label} -> ${bucket.label}!`);
        syncProg();
      } else {
        btn.classList.remove('gentle-shake');
        void btn.offsetWidth;
        btn.classList.add('gentle-shake');
        this._recordMiss(`Does ${item.label} go in ${bucket.label}? Try another box!`);
      }
    };

    act.buckets.forEach(b => {
      const box = document.createElement('button');
      box.className = 'sort-bucket-zone';
      box.style.left = `${b.x}%`;
      box.style.top = `${b.y}%`;
      box.style.width = `${b.w}%`;
      box.style.height = `${b.h}%`;
      box.style.setProperty('--bucket-color', b.color);
      box.innerHTML = `<span class="bucket-counter" style="background:${b.color}">0/4</span>`;

      box.addEventListener('click', () => {
        if (selectedItem && !sorted.has(selectedItem.id)) assign(selectedItem, b);
      });
      this.overlay.appendChild(box);
      bucketEls.set(b.id, box);
    });

    act.items.forEach(item => {
      const btn = document.createElement('button');
      btn.className = 'sort-item-hotspot';
      btn.style.left = `${item.x - 5.8}%`;
      btn.style.top = `${item.y - 4.5}%`;
      btn.style.width = '11.6%';
      btn.style.height = '9.0%';

      btn.addEventListener('pointerdown', e => {
        if (this.mode !== 'play' || sorted.has(item.id)) return;
        e.preventDefault();
        e.stopPropagation();
        btn.setPointerCapture(e.pointerId);
        itemEls.forEach(el => el.classList.remove('selected'));
        selectedItem = item;
        dragItem = item;
        btn.classList.add('selected');
        dragLine.setAttribute('x1', item.x);
        dragLine.setAttribute('y1', item.y);
        dragLine.setAttribute('x2', item.x);
        dragLine.setAttribute('y2', item.y);
        dragLine.setAttribute('visibility', 'visible');
        sound.playPop(520);
      });

      btn.addEventListener('pointermove', e => {
        if (!dragItem || dragItem.id !== item.id) return;
        const [x, y] = this._pctCoords(e);
        dragLine.setAttribute('x2', x);
        dragLine.setAttribute('y2', y);
        this.fx.trailAtClient(e.clientX, e.clientY, '#A855F7');
      });

      btn.addEventListener('pointerup', e => {
        if (!dragItem || dragItem.id !== item.id) return;
        dragItem = null;
        const [x, y] = this._pctCoords(e);
        const hitB = act.buckets.find(b =>
          x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.h + 2
        );
        if (hitB) assign(item, hitB);
        else dragLine.setAttribute('visibility', 'hidden');
      });

      this.overlay.appendChild(btn);
      itemEls.set(item.id, btn);
    });

    syncProg();
  }

  // =========================================================================
  // 8 & 9. KITE COLOR QUEST (Stage 8) & RAINBOW SUM BLAST (Stage 9)
  // =========================================================================
  _setupColorByKey(act, isSumMode) {
    let activeKeyObj = act.colorKey[0];
    const coloredRegions = new Set();

    // Precompute pixel masks for each target region
    const regionMasks = act.regions.map(reg => {
      const combined = new Uint8Array(this.coloring.width * this.coloring.height);
      for (const [sxPct, syPct] of reg.seeds) {
        const px = Math.round((sxPct / 100) * this.coloring.width);
        const py = Math.round((syPct / 100) * this.coloring.height);
        const res = this.coloring.computeRegionMaskAt(px, py);
        if (res && res.mask) {
          const m = res.mask;
          for (let i = 0; i < m.length; i++) if (m[i]) combined[i] = 1;
        }
      }
      return { reg, combined };
    });

    const renderPaintPots = () => {
      this.dock.innerHTML = `
        <div class="paint-pots-row">
          ${act.colorKey.map(k => `
            <button class="paint-pot-btn ${k.key === activeKeyObj.key ? 'active' : ''}"
                    data-key="${k.key}"
                    style="--pot-color:${k.hex}">
              <span class="pot-circle" style="background:${k.hex}">${k.short}</span>
              <span class="pot-name">${k.label}</span>
            </button>
          `).join('')}
        </div>
      `;
      this.dock.querySelectorAll('.paint-pot-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const found = act.colorKey.find(k => k.key === btn.dataset.key);
          if (found) {
            activeKeyObj = found;
            sound.playPop(560);
            renderPaintPots();
          }
        });
      });
    };
    renderPaintPots();
    this.onProgress(0, act.regions.length);

    const sumBadges = new Map();
    if (isSumMode) {
      act.regions.forEach(reg => {
        const b = document.createElement('div');
        b.className = 'sum-eq-badge pointer-none';
        b.style.left = `${reg.eqPos[0]}%`;
        b.style.top = `${reg.eqPos[1]}%`;
        b.textContent = '?';
        this.overlay.appendChild(b);
        sumBadges.set(reg.id, b);
      });
    }

    const onTap = e => {
      if (this.mode !== 'play') return;
      const [xPct, yPct] = this._pctCoords(e);

      const px = Math.round((xPct / 100) * this.coloring.width);
      const py = Math.round((yPct / 100) * this.coloring.height);
      const openPt = this.coloring._findNearestOpenPixel(px, py);
      if (!openPt) return;

      const idx = openPt[1] * this.coloring.width + openPt[0];
      const hitEntry = regionMasks.find(entry => entry.combined[idx] === 1);

      if (hitEntry) {
        const { reg, combined } = hitEntry;
        if (reg.key === activeKeyObj.key) {
          this.coloring.applyMaskFill(combined, activeKeyObj.hex, true);
          const firstTime = !coloredRegions.has(reg.id);
          coloredRegions.add(reg.id);

          if (isSumMode) {
            const b = sumBadges.get(reg.id);
            if (b) {
              b.textContent = String(reg.answer);
              b.classList.add('solved');
              b.style.background = activeKeyObj.hex;
            }
          }

          if (firstTime) {
            this._scoreHit(
              xPct,
              yPct,
              activeKeyObj.hex,
              100,
              isSumMode ? `${reg.expr} = ${reg.answer}! Splash!` : `Nice! #${reg.key} is ${activeKeyObj.label}!`
            );
            this.onProgress(coloredRegions.size, act.regions.length);
            if (coloredRegions.size === act.regions.length) this._markDoneOnce();
          } else {
            sound.playSplash();
          }
        } else {
          if (isSumMode) {
            this._recordMiss(`What is ${reg.expr}? Pick that sum's paint pot below!`);
          } else {
            const want = act.colorKey.find(k => k.key === reg.key);
            this._recordMiss(`That spot is #${reg.key} — tap the ${want?.short} ${want?.label} paint pot!`);
          }
        }
      } else {
        // Unnumbered area (Emma's hair, face, shorts) — let kids splash freely!
        const res = this.coloring.bucketFillAtPct(xPct, yPct, activeKeyObj.hex);
        if (res.filled) {
          sound.playSplash();
          this.fx.burstAtClient(e.clientX, e.clientY, { count: 12, color: activeKeyObj.hex });
        }
      }
    };

    this.overlay.addEventListener('click', onTap);
    this.cleanupFns.push(() => this.overlay.removeEventListener('click', onTap));
  }

  // =========================================================================
  // 10. COSMIC PICTURE SUDOKU (Boss Stage 10)
  // =========================================================================
  _setupPictureSudoku(act) {
    const stampSprites = {};
    const stampUrls = {};

    for (const [id, crop] of Object.entries(act.stampCrops)) {
      const sx = Math.round((crop.x / 100) * this.coloring.width);
      const sy = Math.round((crop.y / 100) * this.coloring.height);
      const sw = Math.round((crop.w / 100) * this.coloring.width);
      const sh = Math.round((crop.h / 100) * this.coloring.height);

      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const ctx = c.getContext('2d');
      ctx.drawImage(this.coloring.sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

      const imgData = ctx.getImageData(0, 0, sw, sh);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
        d[i + 3] = lum > 240 ? 0 : Math.min(255, Math.round((255 - lum) * 1.1));
      }
      ctx.putImageData(imgData, 0, 0);
      stampSprites[id] = c;
      stampUrls[id] = c.toDataURL('image/png');
    }

    let activeStamp = 'moon';
    const grid = act.initialGrid.map(row => [...row]);
    const cellBtns = [];

    const renderDock = () => {
      this.dock.innerHTML = `
        <div class="sudoku-dock-row">
          ${Object.entries(act.stampCrops).map(([id, info]) => `
            <button class="sudoku-tile-btn ${activeStamp === id ? 'active' : ''}" data-stamp="${id}">
              <img src="${stampUrls[id]}" alt="${info.label}" />
              <span>${info.label}</span>
            </button>
          `).join('')}
          <button class="sudoku-tile-btn ${activeStamp === 'erase' ? 'active' : ''}" data-stamp="erase">
            <span class="erase-ico">🧹</span>
            <span>Erase</span>
          </button>
        </div>
      `;
      this.dock.querySelectorAll('.sudoku-tile-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeStamp = btn.dataset.stamp;
          sound.playPop(540);
          renderDock();
        });
      });
    };
    renderDock();

    const redrawStamps = () => {
      const sctx = this.coloring.stampCtx;
      const W = this.coloring.width;
      const H = this.coloring.height;
      sctx.clearRect(0, 0, W, H);

      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (act.initialGrid[r][c] !== null) continue;
          const val = grid[r][c];
          if (!val || !stampSprites[val]) continue;

          const sp = stampSprites[val];
          const cxPct = act.gridBox.left + (c + 0.5) * act.gridBox.colW;
          const cyPct = act.gridBox.top + (r + 0.5) * act.gridBox.rowH;
          const drawW = Math.round((act.gridBox.colW * 0.72 / 100) * W);
          const drawH = Math.round(drawW * (sp.height / sp.width));
          sctx.drawImage(sp, Math.round((cxPct / 100) * W - drawW / 2), Math.round((cyPct / 100) * H - drawH / 2), drawW, drawH);
        }
      }
      this.coloring.rebuildDynamicBarrierFromStamps();
    };

    const evaluateGrid = (placedR = -1, placedC = -1) => {
      let filled = 0;
      let total = 0;
      let anyConflict = false;
      let placedConflict = false;

      cellBtns.forEach(({ btn }) => btn.classList.remove('conflict', 'valid-stamp'));

      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (act.initialGrid[r][c] === null) {
            total++;
            if (grid[r][c]) filled++;
          }
        }
      }

      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const val = grid[r][c];
          if (!val) continue;
          let bad = false;
          for (let k = 0; k < 4; k++) {
            if (k !== c && grid[r][k] === val) bad = true;
            if (k !== r && grid[k][c] === val) bad = true;
          }
          const entry = cellBtns.find(e => e.r === r && e.c === c);
          if (bad) {
            anyConflict = true;
            if (r === placedR && c === placedC) placedConflict = true;
            if (entry) entry.btn.classList.add('conflict');
          } else if (entry && act.initialGrid[r][c] === null) {
            entry.btn.classList.add('valid-stamp');
          }
        }
      }

      this.onProgress(filled, total);

      if (placedR >= 0) {
        const cxPct = act.gridBox.left + (placedC + 0.5) * act.gridBox.colW;
        const cyPct = act.gridBox.top + (placedR + 0.5) * act.gridBox.rowH;
        const val = grid[placedR][placedC];
        if (val && placedConflict) {
          this._recordMiss(`Already a ${act.stampCrops[val].label} in that row or column!`);
        } else if (val) {
          this._scoreHit(cxPct, cyPct, '#A855F7', 120, `Great fit! ${act.stampCrops[val].label} placed!`);
        }
      }

      if (filled === total && !anyConflict) {
        this._markDoneOnce();
      }
    };

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const fixed = act.initialGrid[r][c] !== null;
        const btn = document.createElement('button');
        btn.className = `sudoku-cell-btn ${fixed ? 'fixed' : 'editable'}`;
        btn.style.left = `${act.gridBox.left + c * act.gridBox.colW}%`;
        btn.style.top = `${act.gridBox.top + r * act.gridBox.rowH}%`;
        btn.style.width = `${act.gridBox.colW}%`;
        btn.style.height = `${act.gridBox.rowH}%`;

        if (!fixed) {
          btn.addEventListener('click', () => {
            grid[r][c] = activeStamp === 'erase' ? null : activeStamp;
            if (activeStamp === 'erase') sound.playPop(360);
            redrawStamps();
            evaluateGrid(r, c);
          });
        }

        this.overlay.appendChild(btn);
        cellBtns.push({ r, c, btn });
      }
    }

    evaluateGrid();
  }
}
