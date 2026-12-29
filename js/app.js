// Mobile Video-Game App Orchestrator: Splash -> Winding World Map -> Live Action Arena -> 3-Star Victory!

import { ACTIVITIES, WORLDS, PALETTE } from './activitiesData.js';
import { SmartColoringEngine } from './coloringEngine.js';
import { ActivityGameController } from './gameOverlay.js';
import { GameFXEngine } from './fxEngine.js';
import { sound } from './soundBuddy.js';

const STORAGE_KEY = 'opa_emma_mobile_quest_v2';

class OpaEmmaMobileGame {
  constructor() {
    this._checkUrlResetParam();
    this.save = this._loadSave();
    this.currentIdx = 0;
    this.currentMode = 'play';
    this.sessionScore = 0;

    this._initRefs();
    this.fx = new GameFXEngine(document.getElementById('fx-canvas'));
    this._initColoring();
    this._initGame();
    this._initCrayonTray();
    this._initEvents();
    this._initCertificate();

    this.updateHUD();
    this.renderWorldMap();
    this.renderStickers();
  }

  _freshSave() {
    return {
      stageStars: {},  // { 'act-01': 3, ... }
      stickers: {},    // { 'stk-driver': true, ... }
      coins: 0,
      kidName: ''
    };
  }

  _checkUrlResetParam() {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('reset') === '1') {
        localStorage.removeItem(STORAGE_KEY);
        url.searchParams.delete('reset');
        window.history.replaceState({}, '', url.toString());
      }
    } catch (_) {}
  }

  _loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...this._freshSave(), ...JSON.parse(raw) };
    } catch (_) {}
    return this._freshSave();
  }

  _persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch (_) {}
  }

  _initRefs() {
    this.phoneShell = document.getElementById('phone-shell');
    this.screens = {
      splash: document.getElementById('screen-splash'),
      hub: document.getElementById('screen-hub'),
      arena: document.getElementById('screen-arena')
    };
    this.hubTabs = {
      quest: document.getElementById('tab-quest'),
      stickers: document.getElementById('tab-stickers'),
      trophy: document.getElementById('tab-trophy')
    };
    this.viewportWin = document.getElementById('game-viewport-window');
    this.canvasStack = document.getElementById('page-canvas-stack');
    this.companionText = document.getElementById('companion-text');
    this.comboBadge = document.getElementById('combo-badge');
    this.victoryOverlay = document.getElementById('victory-overlay');
    this.testerOverlay = document.getElementById('tester-overlay');
  }

  _initColoring() {
    this.coloring = new SmartColoringEngine({
      colorCanvas: document.getElementById('color-canvas'),
      inkCanvas: document.getElementById('ink-canvas'),
      stampCanvas: document.getElementById('stamp-canvas'),
      onColorAction: evt => {
        if (evt.type === 'bucket') {
          sound.playSplash();
          if (evt.xPct && evt.yPct) {
            const rect = this.canvasStack.getBoundingClientRect();
            const cx = rect.left + (evt.xPct / 100) * rect.width;
            const cy = rect.top + (evt.yPct / 100) * rect.height;
            this.fx.burstAtClient(cx, cy, {
              count: 16,
              color: evt.color === 'rainbow' ? '#FACC15' : evt.color
            });
          }
        }
        this.game?.notifyColorAction(evt);
      }
    });
  }

  _initGame() {
    this.game = new ActivityGameController({
      overlayContainer: document.getElementById('game-overlay'),
      dockContainer: document.getElementById('play-context-dock'),
      coloringEngine: this.coloring,
      fxEngine: this.fx,
      onProgress: (done, total) => {
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        document.getElementById('arena-xp-fill').style.width = `${pct}%`;
        const act = ACTIVITIES[this.currentIdx];
        const prefix = act.stageNum > 0 ? `STAGE ${act.stageNum}` : 'ART PAD';
        document.getElementById('arena-xp-text').textContent = `${prefix} · ${done}/${total}`;
      },
      onHit: ({ pts, combo, cheer }) => {
        this.sessionScore += pts;
        this.companionText.textContent = cheer;
        this.comboBadge.textContent = combo >= 2 ? `🔥 x${combo}` : `⭐ ${this.sessionScore}`;
        this.comboBadge.classList.remove('hot');
        void this.comboBadge.offsetWidth;
        if (combo >= 2) this.comboBadge.classList.add('hot');

        this.viewportWin.classList.remove('hit-pop');
        void this.viewportWin.offsetWidth;
        this.viewportWin.classList.add('hit-pop');
      },
      onMiss: ({ hint }) => {
        this.companionText.textContent = `💡 ${hint}`;
        this.comboBadge.textContent = `⭐ ${this.sessionScore}`;
        this.comboBadge.classList.remove('hot');
      },
      onComplete: ({ activity, stars }) => {
        const prev = this.save.stageStars[activity.id] || 0;
        if (activity.stageNum > 0) {
          this.save.stageStars[activity.id] = Math.max(prev, stars);
        }
        this.save.coins += 50;
        if (activity.sticker) {
          this.save.stickers[activity.sticker.id] = true;
        }
        this._persist();
        this.updateHUD();
        this.renderWorldMap();
        this.renderStickers();

        setTimeout(() => this.showVictoryOverlay(activity, stars), 550);
      }
    });
  }

  _initCrayonTray() {
    const carousel = document.getElementById('crayon-carousel');
    carousel.innerHTML = '';

    PALETTE.forEach((sw, idx) => {
      const btn = document.createElement('button');
      btn.className = `crayon-stick-btn ${sw.hex === 'rainbow' ? 'rainbow-stick' : ''} ${idx === 0 ? 'active' : ''}`;
      if (sw.hex !== 'rainbow') {
        btn.style.setProperty('--crayon-hex', sw.hex);
      }
      btn.title = sw.name;

      btn.addEventListener('click', () => {
        carousel.querySelectorAll('.crayon-stick-btn').forEach(el => el.classList.remove('active'));
        btn.classList.add('active');
        this.coloring.colorHex = sw.hex;
        if (this.coloring.tool === 'eraser') {
          this._setPaintTool('bucket');
        }
        sound.playPop(580);
      });

      carousel.appendChild(btn);
    });

    document.querySelectorAll('.m-tool-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this._setPaintTool(btn.dataset.tool);
        sound.playPop(520);
      });
    });

    const neatPill = document.getElementById('neat-toggle-pill');
    neatPill.addEventListener('click', () => {
      this.coloring.neatLines = !this.coloring.neatLines;
      neatPill.classList.toggle('active', this.coloring.neatLines);
      neatPill.textContent = this.coloring.neatLines ? '🔒 Neat' : '✏️ Free';
      sound.playPop(500);
    });

    document.getElementById('undo-pill-btn').addEventListener('click', () => {
      if (this.coloring.undo()) sound.playPop(420);
    });

    document.getElementById('clear-pill-btn').addEventListener('click', () => {
      this.coloring.clearColoring();
      sound.playPop(340);
      this.companionText.textContent = '🧽 Clean slate! Splash new colors!';
    });

    document.getElementById('save-pill-btn').addEventListener('click', () => {
      const act = ACTIVITIES[this.currentIdx];
      const a = document.createElement('a');
      a.href = this.coloring.exportMergedDataURL();
      a.download = `Opa-Emma-${act.title.replace(/\s+/g, '-')}.png`;
      a.click();
      sound.playCoin();
      this.companionText.textContent = '📸 Saved your colorful masterpiece!';
    });
  }

  _setPaintTool(tool) {
    this.coloring.tool = tool;
    document.querySelectorAll('.m-tool-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tool === tool);
    });
  }

  _initEvents() {
    // Desktop Phone vs Tablet preview toggle
    const sizeBtn = document.getElementById('toggle-device-size-btn');
    sizeBtn?.addEventListener('click', () => {
      const tablet = this.phoneShell.classList.toggle('tablet-mode');
      sizeBtn.textContent = tablet ? '📱 Switch to Phone Width' : '📟 Switch to Tablet Width';
      setTimeout(() => this._fitStageViewport(), 280);
    });

    window.addEventListener('resize', () => this._fitStageViewport());

    // Splash Play Button
    document.getElementById('splash-play-btn').addEventListener('click', () => {
      sound.playFanfare();
      this.showScreen('hub');
    });

    // Audio HUD toggles
    document.getElementById('music-toggle-btn').addEventListener('click', e => {
      const on = sound.toggleMusic();
      e.currentTarget.style.opacity = on ? '1' : '0.55';
      e.currentTarget.textContent = on ? '🎵' : '🔕';
    });

    document.getElementById('sfx-toggle-btn').addEventListener('click', e => {
      const muted = sound.toggleMute();
      e.currentTarget.textContent = muted ? '🔇' : '🔊';
    });

    // Hub Bottom Tab Bar
    document.querySelectorAll('.tabbar-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        sound.playPop(520);
        if (tab === 'artpad') {
          const bonusIdx = ACTIVITIES.findIndex(a => a.id === 'meet-bonus');
          this.launchStage(bonusIdx >= 0 ? bonusIdx : 4);
          return;
        }
        document.querySelectorAll('.tabbar-btn').forEach(b => b.classList.toggle('active', b === btn));
        Object.entries(this.hubTabs).forEach(([k, el]) => el.classList.toggle('hidden', k !== tab));
        if (tab === 'trophy') this.drawCertificate();
      });
    });

    // Arena controls
    document.getElementById('arena-exit-btn').addEventListener('click', () => {
      sound.playPop(420);
      this.showScreen('hub');
    });

    document.getElementById('companion-speak-btn').addEventListener('click', () => {
      const act = ACTIVITIES[this.currentIdx];
      if (act) sound.speak(act.voicePrompt);
    });

    document.getElementById('mode-play-btn').addEventListener('click', () => {
      this.setArenaMode('play');
      sound.playPop(540);
    });

    document.getElementById('mode-paint-btn').addEventListener('click', () => {
      this.setArenaMode('color');
      sound.playPop(580);
    });

    // Victory Modal Buttons
    document.getElementById('victory-next-btn').addEventListener('click', () => {
      this.victoryOverlay.classList.add('hidden');
      const questList = ACTIVITIES.filter(a => a.stageNum > 0);
      const curAct = ACTIVITIES[this.currentIdx];
      const qIdx = questList.indexOf(curAct);
      const nextAct = questList[(qIdx + 1) % questList.length];
      this.launchStage(ACTIVITIES.indexOf(nextAct));
    });

    document.getElementById('victory-paint-btn').addEventListener('click', () => {
      this.victoryOverlay.classList.add('hidden');
      this.setArenaMode('color');
      this.companionText.textContent = '🎨 Splash any colors you want onto your picture!';
    });

    document.getElementById('victory-map-btn').addEventListener('click', () => {
      this.victoryOverlay.classList.add('hidden');
      this.showScreen('hub');
    });

    // Playtest Menu / Reset Progress for New Tester
    document.getElementById('hub-tester-btn')?.addEventListener('click', () => {
      sound.playPop(520);
      this.openTesterModal();
    });

    document.getElementById('splash-reset-btn')?.addEventListener('click', () => {
      sound.playPop(520);
      this.openTesterModal();
    });

    document.getElementById('cancel-tester-btn')?.addEventListener('click', () => {
      sound.playPop(420);
      this.testerOverlay.classList.add('hidden');
    });

    this.testerOverlay?.addEventListener('click', e => {
      if (e.target === this.testerOverlay) {
        this.testerOverlay.classList.add('hidden');
      }
    });

    document.getElementById('confirm-reset-btn')?.addEventListener('click', () => {
      this.resetForNewTester();
    });

    document.getElementById('share-test-link-btn')?.addEventListener('click', async e => {
      const btn = e.currentTarget;
      const shareUrl = window.location.href.split('#')[0];
      const shareData = {
        title: 'Opa & Emma: Fun & Learn Quest!',
        text: 'Come test our Opa & Emma kids activity & coloring game!',
        url: shareUrl
      };
      sound.playPop(580);
      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch (_) {}
      }
      try {
        await navigator.clipboard.writeText(shareUrl);
        const prev = btn.textContent;
        btn.textContent = '✅ Link Copied to Clipboard!';
        setTimeout(() => {
          btn.textContent = prev;
        }, 2200);
      } catch (_) {
        window.prompt('Copy this link to share with testers:', shareUrl);
      }
    });
  }

  _hasSavedProgress() {
    const hasStars = Object.values(this.save.stageStars || {}).some(v => v > 0);
    const hasStickers = Object.keys(this.save.stickers || {}).length > 0;
    const hasCoins = (this.save.coins || 0) > 0;
    const hasName = Boolean((this.save.kidName || '').trim());
    return hasStars || hasStickers || hasCoins || hasName;
  }

  openTesterModal() {
    const questActs = ACTIVITIES.filter(a => a.stageNum > 0);
    const earnedStars = questActs.reduce((sum, a) => sum + (this.save.stageStars[a.id] || 0), 0);
    const maxStars = questActs.length * 3;
    const stickersCount = Object.keys(this.save.stickers || {}).length;
    const namePart = (this.save.kidName || '').trim()
      ? ` · 🏆 "${this.save.kidName.trim()}"`
      : '';

    const summaryEl = document.getElementById('tester-summary-text');
    if (summaryEl) {
      summaryEl.textContent = this._hasSavedProgress()
        ? `Saved on this device: ⭐ ${earnedStars}/${maxStars} Stars · 🪙 ${this.save.coins || 0} Coins · 📒 ${stickersCount} Stickers${namePart}`
        : 'This device already has a fresh slate (0 stars) — ready to play or share!';
    }
    this.testerOverlay?.classList.remove('hidden');
  }

  resetForNewTester() {
    this.save = this._freshSave();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}

    const nameInput = document.getElementById('kid-name-input');
    if (nameInput) nameInput.value = '';

    this.coloring?.clearColoring();
    this.updateHUD();
    this.renderWorldMap();
    this.renderStickers();
    this.drawCertificate();

    // Reset hub tab back to Quest Map scrolled to top
    document.querySelectorAll('.tabbar-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === 'quest');
    });
    Object.entries(this.hubTabs).forEach(([k, el]) => {
      el.classList.toggle('hidden', k !== 'quest');
      if (k === 'quest') el.scrollTop = 0;
    });

    this.testerOverlay?.classList.add('hidden');
    this.victoryOverlay?.classList.add('hidden');
    this.showScreen('splash');

    sound.playFanfare();
    this.fx.confettiShower();
  }

  showScreen(key) {
    Object.entries(this.screens).forEach(([k, el]) => {
      el.classList.toggle('hidden', k !== key);
    });
  }

  updateHUD() {
    const questActs = ACTIVITIES.filter(a => a.stageNum > 0);
    const earnedStars = questActs.reduce((sum, a) => sum + (this.save.stageStars[a.id] || 0), 0);
    const maxStars = questActs.length * 3;
    document.getElementById('hud-stars-count').textContent = `${earnedStars}/${maxStars}`;
    document.getElementById('hud-coins-count').textContent = String(this.save.coins || 0);
    document.getElementById('splash-reset-btn')?.classList.toggle('hidden', !this._hasSavedProgress());
  }

  renderWorldMap() {
    const container = document.getElementById('quest-worlds-container');
    container.innerHTML = '';

    const questActs = ACTIVITIES.filter(a => a.stageNum > 0);
    // Find current frontier stage (first unbeaten stage, or last stage)
    const frontierAct = questActs.find(a => !this.save.stageStars[a.id]) || questActs[questActs.length - 1];
    const offsets = ['pos-mid', 'pos-right', 'pos-mid', 'pos-left'];

    WORLDS.forEach(world => {
      const stages = questActs.filter(a => a.worldId === world.id);
      const zone = document.createElement('div');
      zone.className = 'world-zone';
      zone.style.background = world.bg;

      zone.innerHTML = `
        <div class="world-banner">${world.icon} ${world.name}</div>
        <div class="trail-nodes-col"></div>
      `;

      const col = zone.querySelector('.trail-nodes-col');

      stages.forEach(act => {
        const realIdx = ACTIVITIES.indexOf(act);
        const stars = this.save.stageStars[act.id] || 0;
        const isCurrent = act.id === frontierAct.id;
        const posClass = offsets[(act.stageNum - 1) % offsets.length];

        const row = document.createElement('div');
        row.className = `stage-node-row ${posClass}`;

        const starsDisp = [1, 2, 3].map(i => (i <= stars ? '⭐' : '☆')).join('');

        row.innerHTML = `
          <button class="stage-node-btn ${stars > 0 ? 'done' : ''} ${isCurrent ? 'current' : ''}">
            ${isCurrent ? `<div class="node-avatar-floater"><img src="assets/pages/mascot-duo.png" alt="Opa & Emma" /></div>` : ''}
            <div class="node-circle">
              <span class="node-emoji">${act.icon}</span>
              <span class="node-num">LVL ${act.stageNum}</span>
            </div>
            <div class="node-stars-pill">${starsDisp}</div>
            <div class="node-title-tag">${act.title}</div>
          </button>
        `;

        row.querySelector('.stage-node-btn').addEventListener('click', () => {
          sound.playPop(580);
          this.launchStage(realIdx);
        });

        col.appendChild(row);
      });

      container.appendChild(zone);
    });
  }

  renderStickers() {
    const grid = document.getElementById('stickers-grid');
    grid.innerHTML = '';

    ACTIVITIES.forEach(act => {
      if (!act.sticker) return;
      const unlocked = Boolean(this.save.stickers[act.sticker.id]);
      const tile = document.createElement('button');
      tile.className = `sticker-slot ${unlocked ? 'unlocked' : ''}`;
      tile.innerHTML = `
        <span class="sticker-ico">${act.sticker.emoji}</span>
        <span class="sticker-lbl">${unlocked ? act.sticker.name : `Stage ${act.stageNum || 'Art'}`}</span>
      `;
      tile.addEventListener('click', e => {
        if (unlocked) {
          sound.playCoin();
          this.fx.burstAtClient(e.clientX, e.clientY, { count: 20, scoreText: act.sticker.emoji });
          sound.speak(act.sticker.name);
        } else {
          sound.playPop(400);
          this.launchStage(ACTIVITIES.indexOf(act));
        }
      });
      grid.appendChild(tile);
    });
  }

  async launchStage(idx) {
    this.currentIdx = idx;
    const act = ACTIVITIES[idx];
    if (!act) return;

    this.sessionScore = 0;
    this.comboBadge.textContent = '⭐ 0';
    this.comboBadge.classList.remove('hot');
    this.companionText.textContent = act.shortPrompt;

    this.showScreen('arena');

    await this.coloring.loadPage(act.image, act.virtualBarriers || []);
    this._applyTightViewport(act);
    this.game.loadActivity(act);

    this.setArenaMode(act.defaultMode || 'play');
  }

  // Crops worksheet margins tightly while preserving 100% pixel-accurate coordinates!
  _applyTightViewport(act) {
    const vp = act.viewport || { left: 7, top: 24, width: 86, height: 64 };
    this.activeViewport = vp;

    this.canvasStack.style.width = `${(100 / vp.width) * 100}%`;
    this.canvasStack.style.height = `${(100 / vp.height) * 100}%`;
    this.canvasStack.style.left = `${-(vp.left / vp.width) * 100}%`;
    this.canvasStack.style.top = `${-(vp.top / vp.height) * 100}%`;

    requestAnimationFrame(() => this._fitStageViewport());
  }

  _fitStageViewport() {
    if (!this.activeViewport || this.screens.arena.classList.contains('hidden')) return;
    const wrap = this.viewportWin.parentElement;
    if (!wrap) return;
    const availW = wrap.clientWidth - 16;
    const availH = wrap.clientHeight - 8;
    if (availW <= 0 || availH <= 0) return;

    const aspect = (this.activeViewport.width * 1100) / (this.activeViewport.height * 1424);
    let targetW = availW;
    let targetH = targetW / aspect;
    if (targetH > availH) {
      targetH = availH;
      targetW = targetH * aspect;
    }

    this.viewportWin.style.width = `${Math.floor(targetW)}px`;
    this.viewportWin.style.height = `${Math.floor(targetH)}px`;
  }

  setArenaMode(mode) {
    this.currentMode = mode;
    const act = ACTIVITIES[this.currentIdx];

    document.getElementById('mode-play-btn').classList.toggle('active', mode === 'play');
    document.getElementById('mode-paint-btn').classList.toggle('active', mode === 'color');

    const isPaint = mode === 'color';
    document.getElementById('paint-crayon-tray').classList.toggle('hidden', !isPaint);
    document.getElementById('paint-quick-actions').classList.toggle('hidden', !isPaint);

    // Keep Claim Stars bar visible on free-coloring stages, hide play dock on other stages during Free Paint
    const hidePlayDock = isPaint && act?.type !== 'free-coloring';
    document.getElementById('play-context-dock').classList.toggle('hidden', hidePlayDock);

    if (isPaint && act?.type !== 'free-coloring') {
      this.companionText.textContent = '🎨 Tap with Magic Bucket or swipe with Neat Crayon!';
    } else if (act) {
      this.companionText.textContent = act.shortPrompt;
    }

    this.game.setMode(mode);
    requestAnimationFrame(() => this._fitStageViewport());
  }

  showVictoryOverlay(act, starsCount) {
    const starEls = [
      document.getElementById('v-star-1'),
      document.getElementById('v-star-2'),
      document.getElementById('v-star-3')
    ];
    starEls.forEach(el => el.classList.remove('lit'));

    if (act.sticker) {
      document.getElementById('v-sticker-emoji').textContent = act.sticker.emoji;
      document.getElementById('v-sticker-name').textContent = act.sticker.name;
    }
    document.getElementById('victory-cheer-text').textContent =
      `Awesome job beating "${act.title}"!`;

    this.victoryOverlay.classList.remove('hidden');

    // Slam stars 1..starsCount sequentially with rising arcade chime!
    for (let i = 0; i < starsCount; i++) {
      setTimeout(() => {
        starEls[i].classList.add('lit');
        sound.playStarSlam(i + 1);
      }, 220 + i * 260);
    }
  }

  _initCertificate() {
    this.certImg = new Image();
    this.certImg.src = 'assets/pages/page-64-certificate.png';
    this.certImg.onload = () => this.drawCertificate();

    const input = document.getElementById('kid-name-input');
    input.value = this.save.kidName || '';
    input.addEventListener('input', () => {
      this.save.kidName = input.value;
      this._persist();
      this.drawCertificate();
    });

    document.getElementById('download-cert-btn').addEventListener('click', () => {
      this.drawCertificate();
      const canvas = document.getElementById('cert-canvas');
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'Opa-Emma-Champion.png';
      a.click();
      sound.playFanfare();
      this.fx.confettiShower();
    });
  }

  drawCertificate() {
    const canvas = document.getElementById('cert-canvas');
    if (!canvas || !this.certImg.complete) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(this.certImg, 0, 0, canvas.width, canvas.height);

    const name = (this.save.kidName || '').trim();
    if (name) {
      ctx.save();
      ctx.font = '900 56px "Nunito", "Avenir Next Rounded", sans-serif';
      ctx.fillStyle = '#6D28D9';
      ctx.textAlign = 'center';
      ctx.fillText(name, canvas.width * 0.495, canvas.height * 0.692);
      ctx.restore();
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.opaEmmaGame = new OpaEmmaMobileGame();
});
