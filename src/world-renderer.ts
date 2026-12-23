import { BIOMES, resolveTimePhase } from './palettes';
import {
  drawCampfire,
  drawCompanionSprite,
  drawCropSprite,
  drawHomesteadCottage,
  drawLandmarkSprite,
  drawPineSprite,
  drawPixelText,
  measurePixelText,
  pxRect
} from './pixel-sprites';
import {
  FocusSessionState,
  HitTarget,
  ResolvedTimePhase,
  VaultSnapshot,
  VaultValeSettings
} from './types';

export const LOGICAL_H = 222;
export const SURFACE_Y = 76;
export const HORIZON_TOP_H = 82;
export const STRATUM_H = 35;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

export class WorldRenderer {
  private displayCanvas: HTMLCanvasElement;
  private bufferCanvas: HTMLCanvasElement;
  private logicalW = 240;
  private scale = 3;
  private tick = 0;
  private rafId: number | null = null;
  private lastFrameTs = 0;
  private snapshot: VaultSnapshot;
  private settings: VaultValeSettings;
  private focusState: FocusSessionState;
  private hitTargets: HitTarget[] = [];
  private hoveredId: string | null = null;
  private companionX = 0.62;
  private companionDir: 1 | -1 = 1;
  private particles: Particle[] = [];
  private reducedMotion = false;

  constructor(
    canvas: HTMLCanvasElement,
    snapshot: VaultSnapshot,
    settings: VaultValeSettings,
    focusState: FocusSessionState
  ) {
    this.displayCanvas = canvas;
    this.bufferCanvas = document.createElement('canvas');
    this.snapshot = snapshot;
    this.settings = settings;
    this.focusState = focusState;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.initParticles();
    this.resizeToContainer();
  }

  private initParticles(): void {
    this.particles = [];
    for (let i = 0; i < 22; i++) {
      this.particles.push({
        x: (i * 47 + 13) % 320,
        y: (i * 23 + 7) % 82,
        vx: ((i % 3) - 1) * 0.14 + 0.08,
        vy: 0.08 + (i % 4) * 0.05,
        size: i % 5 === 0 ? 2 : 1,
        phase: i * 0.7
      });
    }
  }

  updateData(snapshot: VaultSnapshot, settings: VaultValeSettings, focusState: FocusSessionState): void {
    this.snapshot = snapshot;
    this.settings = settings;
    this.focusState = focusState;
    this.renderFrame();
  }

  setHoveredId(id: string | null): void {
    if (this.hoveredId !== id) {
      this.hoveredId = id;
      this.renderFrame();
    }
  }

  getHitTargets(): HitTarget[] {
    return this.hitTargets;
  }

  getDimensions(): { logicalW: number; logicalH: number; scale: number } {
    return { logicalW: this.logicalW, logicalH: LOGICAL_H, scale: this.scale };
  }

  resizeToContainer(): void {
    const parent = this.displayCanvas.parentElement;
    const cssWidth = parent ? Math.max(240, parent.clientWidth - 2) : 640;
    this.scale = cssWidth >= 820 ? 3 : 2;
    this.logicalW = Math.max(150, Math.min(420, Math.floor(cssWidth / this.scale)));

    this.bufferCanvas.width = this.logicalW;
    this.bufferCanvas.height = LOGICAL_H;

    this.displayCanvas.width = this.logicalW * this.scale;
    this.displayCanvas.height = LOGICAL_H * this.scale;
    this.displayCanvas.style.width = `${this.logicalW * this.scale}px`;
    this.displayCanvas.style.height = `${LOGICAL_H * this.scale}px`;

    this.renderFrame();
  }

  hitTestClientPoint(clientX: number, clientY: number): HitTarget | null {
    const rect = this.displayCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const lx = ((clientX - rect.left) / rect.width) * this.logicalW;
    const ly = ((clientY - rect.top) / rect.height) * LOGICAL_H;

    for (let i = this.hitTargets.length - 1; i >= 0; i--) {
      const t = this.hitTargets[i];
      if (lx >= t.x && lx <= t.x + t.w && ly >= t.y && ly <= t.y + t.h) {
        return t;
      }
    }
    return null;
  }

  startLoop(): void {
    if (this.rafId !== null) return;
    if (this.reducedMotion) {
      this.renderFrame();
      return;
    }
    const step = (ts: number) => {
      if (document.hidden || this.displayCanvas.offsetParent === null) {
        this.rafId = null;
        return;
      }
      if (ts - this.lastFrameTs >= 90) {
        this.lastFrameTs = ts;
        this.tick += 1;
        this.stepSimulation();
        this.renderFrame();
      }
      this.rafId = window.requestAnimationFrame(step);
    };
    this.rafId = window.requestAnimationFrame(step);
  }

  stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private stepSimulation(): void {
    if (this.tick % 2 === 0) {
      const speed = this.focusState.running ? 0.0012 : 0.0024;
      this.companionX += this.companionDir * speed;
      if (this.companionX > 0.86) {
        this.companionX = 0.86;
        this.companionDir = -1;
      } else if (this.companionX < 0.42) {
        this.companionX = 0.42;
        this.companionDir = 1;
      }
    }
    const biome = BIOMES[this.settings.biome] || BIOMES.meadow;
    for (const pt of this.particles) {
      if (biome.particleKind === 'ember' || biome.particleKind === 'spore') {
        pt.y -= pt.vy * 1.4;
        pt.x += Math.sin(this.tick * 0.08 + pt.phase) * 0.35;
        if (pt.y < 14) {
          pt.y = SURFACE_Y - 2;
          pt.x = (pt.x + 73) % this.logicalW;
        }
      } else if (biome.particleKind === 'firefly') {
        pt.x += Math.cos(this.tick * 0.05 + pt.phase) * 0.35;
        pt.y += Math.sin(this.tick * 0.07 + pt.phase) * 0.25;
        if (pt.y > SURFACE_Y - 3) pt.y = SURFACE_Y - 12;
        if (pt.y < 18) pt.y = 26;
      } else {
        // falling leaf / petal / snow
        pt.y += pt.vy * 1.8;
        pt.x += Math.sin(this.tick * 0.06 + pt.phase) * 0.45 + 0.15;
        if (pt.y > SURFACE_Y - 1) {
          pt.y = 4;
          pt.x = (pt.x + 41) % this.logicalW;
        }
      }
      if (pt.x < 0) pt.x += this.logicalW;
      if (pt.x >= this.logicalW) pt.x -= this.logicalW;
    }
  }

  renderToCanvas(targetCtx: CanvasRenderingContext2D, width: number, height: number): void {
    targetCtx.imageSmoothingEnabled = false;
    targetCtx.drawImage(this.bufferCanvas, 0, 0, width, height);
  }

  renderFrame(): void {
    const ctx = this.bufferCanvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const W = this.logicalW;
    const biome = BIOMES[this.settings.biome] || BIOMES.meadow;
    const phase: ResolvedTimePhase = resolveTimePhase(this.settings.timeOfDay);
    const sky = biome.skies[phase];
    const isPro = this.settings.license.active && this.settings.license.tier === 'pro';

    this.hitTargets = [];

    // 1. Smooth Atmospheric Vertical Sky Gradient (eliminates horizontal band dithering seams)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
    skyGrad.addColorStop(0, sky.bands[0]);
    skyGrad.addColorStop(0.34, sky.bands[1]);
    skyGrad.addColorStop(0.68, sky.bands[2]);
    skyGrad.addColorStop(1, sky.bands[3]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, SURFACE_Y);

    // 1b. Winter Aurora Borealis ribbon at dusk/night
    if (biome.id === 'winter' && (phase === 'night' || phase === 'dusk')) {
      for (let ax = 0; ax < W; ax += 2) {
        const wave = Math.round(14 + Math.sin(ax * 0.045 + this.tick * 0.08) * 5 + Math.cos(ax * 0.025) * 3);
        const h = 5 + ((ax * 3) % 5);
        ctx.globalAlpha = phase === 'night' ? 0.24 : 0.14;
        pxRect(ctx, ax, wave, 2, h, ax % 6 === 0 ? '#38bdf8' : '#34d399');
        pxRect(ctx, ax, wave - 2, 2, 3, '#a7f3d0');
      }
      ctx.globalAlpha = 1;
    }

    // 2. Stars (at dawn / dusk / night)
    if (sky.starAlpha > 0) {
      for (let i = 0; i < 24; i++) {
        const sx = (i * 37 + 11) % (W - 6);
        const syPos = 4 + ((i * 19 + 5) % 44);
        const twinkle = !this.reducedMotion && (this.tick + i * 7) % 24 < 4 ? 0.35 : 1;
        ctx.globalAlpha = sky.starAlpha * twinkle;
        pxRect(ctx, sx, syPos, 1, 1, '#f8fafc');
      }
      ctx.globalAlpha = 1;
    }

    // 3. Sun or Crescent Moon
    const orbX = Math.round(W * 0.82);
    const orbY = phase === 'day' ? 16 : 18;
    if (phase === 'night' || phase === 'dusk') {
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -5; dx <= 5; dx++) {
          if (dx * dx + dy * dy <= 24 && (dx - 2) * (dx - 2) + (dy + 1) * (dy + 1) > 16) {
            pxRect(ctx, orbX + dx, orbY + dy, 1, 1, sky.sunOrMoon);
          }
        }
      }
    } else {
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -5; dx <= 5; dx++) {
          if (dx * dx + dy * dy <= 24) {
            pxRect(ctx, orbX + dx, orbY + dy, 1, 1, sky.sunOrMoon);
          }
        }
      }
    }

    // 4. Drifting Pixel Clouds
    const cloudDrift = this.reducedMotion ? 0 : Math.floor(this.tick * 0.08) % (W + 40);
    const clouds = [
      { x: 24, y: 15, w: 24 },
      { x: Math.round(W * 0.45), y: 21, w: 30 },
      { x: Math.round(W * 0.72), y: 12, w: 20 }
    ];
    for (const cl of clouds) {
      const cx = ((cl.x + cloudDrift) % (W + 32)) - 24;
      pxRect(ctx, cx, cl.y, cl.w, 3, sky.cloudShadow);
      pxRect(ctx, cx + 3, cl.y - 2, cl.w - 6, 3, sky.cloudLight);
      pxRect(ctx, cx + 6, cl.y - 4, Math.max(4, cl.w - 12), 2, sky.cloudLight);
    }

    // 5. Parallax Mountain Ridges
    for (let x = 0; x < W; x++) {
      const farY = Math.round(52 - 6 * Math.sin(x * 0.035) - 3 * Math.cos(x * 0.08));
      pxRect(ctx, x, farY, 1, SURFACE_Y - farY, sky.mtnFar);
      const nearY = Math.round(59 - 4 * Math.sin(x * 0.05 + 1.4) - 3 * Math.cos(x * 0.095));
      pxRect(ctx, x, nearY, 1, SURFACE_Y - nearY, sky.mtnNear);
      if (biome.id === 'winter' && farY < 50) {
        pxRect(ctx, x, farY, 1, 2, '#e8f4fa');
      } else if (biome.id === 'ember' && x % 3 === 0) {
        ctx.globalAlpha = 0.25 + 0.12 * Math.sin(this.tick * 0.12 + x * 0.2);
        pxRect(ctx, x, SURFACE_Y - 3, 2, 3, '#f97316');
        ctx.globalAlpha = 1;
      }
    }

    // 6. Biome-Distinct Trees & Horizon Props flanking the Homestead
    const treePositions = [
      { x: 10, h: 16 },
      { x: 22, h: 21 },
      { x: W - 12, h: 19 },
      { x: W - 25, h: 14 }
    ];
    for (const tp of treePositions) {
      drawPineSprite(ctx, tp.x, SURFACE_Y, tp.h, biome);
    }
    if (biome.id === 'mycelium') {
      const mushPulse = !this.reducedMotion && Math.sin(this.tick * 0.14) > 0 ? '#a7f3d0' : '#5eead4';
      for (const mx of [35, W - 36, Math.round(W * 0.54)]) {
        pxRect(ctx, mx, SURFACE_Y - 4, 2, 4, '#cbd5e1');
        pxRect(ctx, mx - 3, SURFACE_Y - 7, 8, 3, '#0f766e');
        pxRect(ctx, mx - 2, SURFACE_Y - 8, 6, 2, '#2dd4bf');
        pxRect(ctx, mx - 1, SURFACE_Y - 7, 1, 1, mushPulse);
        pxRect(ctx, mx + 2, SURFACE_Y - 8, 1, 1, '#ccfbf1');
      }
    }

    // 7. Homestead Cottage (left-center focal structure, clickable!)
    const cottageX = Math.round(W * 0.25);
    drawHomesteadCottage(
      ctx,
      cottageX,
      SURFACE_Y,
      this.snapshot.cottageTier,
      biome,
      sky.windowGlow,
      this.tick
    );
    const tierName =
      this.snapshot.cottageTier === 3
        ? 'Observatory Manor'
        : this.snapshot.cottageTier === 2
        ? 'Guild Study'
        : 'Starter Cabin';
    this.hitTargets.push({
      id: 'cottage',
      x: cottageX - 24,
      y: SURFACE_Y - 36,
      w: 48,
      h: 36,
      title: `${this.snapshot.vaultName} · ${tierName}`,
      subtitle: `${this.snapshot.totalNotes} notes · ${this.snapshot.totalWords.toLocaleString()} words · ${this.snapshot.streakDays}d streak`,
      notePath: this.snapshot.crops[0]?.notePath,
      actionLabel: this.snapshot.crops[0]?.notePath ? 'Open latest note' : undefined
    });

    // 8. Placed Pro Homestead Decor (lantern, planter, bench, shrine)
    const decorList = isPro ? this.settings.placedDecor : [];
    decorList.slice(0, 3).forEach((dec, idx) => {
      const dx = Math.round(W * dec.xNorm);
      if (dec.kind === 'lantern') {
        pxRect(ctx, dx, SURFACE_Y - 12, 1, 12, biome.woodDark);
        pxRect(ctx, dx, SURFACE_Y - 12, 3, 1, biome.woodDark);
        pxRect(ctx, dx + 2, SURFACE_Y - 11, 2, 3, sky.windowGlow);
      } else if (dec.kind === 'bench') {
        pxRect(ctx, dx - 5, SURFACE_Y - 4, 10, 2, biome.woodLight);
        pxRect(ctx, dx - 4, SURFACE_Y - 2, 2, 2, biome.woodDark);
        pxRect(ctx, dx + 2, SURFACE_Y - 2, 2, 2, biome.woodDark);
      } else {
        pxRect(ctx, dx - 3, SURFACE_Y - 4, 6, 4, biome.roofMid);
        pxRect(ctx, dx - 2, SURFACE_Y - 6, 2, 2, biome.treeLight);
        pxRect(ctx, dx + 1, SURFACE_Y - 6, 2, 2, sky.windowGlow);
      }
      if (idx === -1) return;
    });

    // 9. Campfire (Focus Timer beacon, clickable to toggle!)
    const fireX = Math.round(W * 0.48);
    drawCampfire(ctx, fireX, SURFACE_Y, this.focusState.running, this.tick, this.reducedMotion);
    this.hitTargets.push({
      id: 'campfire',
      x: fireX - 8,
      y: SURFACE_Y - 14,
      w: 16,
      h: 14,
      title: this.focusState.running ? 'Campfire Focus Active' : 'Cozy Campfire',
      subtitle: `${this.focusState.completedSessions} focus sessions · ${this.focusState.focusSparks} sparks`,
      actionLabel: this.focusState.running ? 'Click to pause timer' : 'Click to ignite focus timer'
    });

    // 10. 4 Interactive Crop Beds (grown by today's words, tasks, streak, volume)
    const cropStart = Math.round(W * 0.58);
    const cropSpan = Math.round(W * 0.30);
    const cropCount = Math.min(4, this.snapshot.crops.length);
    for (let i = 0; i < cropCount; i++) {
      const crop = this.snapshot.crops[i];
      const cx = Math.round(cropStart + (cropSpan / Math.max(1, cropCount - 1)) * i);
      drawCropSprite(ctx, cx, SURFACE_Y, crop.crop, crop.stage, this.tick, this.reducedMotion);
      this.hitTargets.push({
        id: crop.id,
        x: cx - 7,
        y: SURFACE_Y - 16,
        w: 14,
        h: 16,
        title: `${crop.label} (${crop.crop})`,
        subtitle: `Stage ${crop.stage + 1}/4 · ${crop.progressPct}% toward goal`,
        notePath: crop.notePath,
        actionLabel: crop.notePath ? 'Open note' : undefined
      });
    }

    // 11. Wandering Pixel Companion
    const compX = Math.round(this.companionX * W);
    drawCompanionSprite(
      ctx,
      compX,
      SURFACE_Y,
      this.settings.companion,
      this.companionDir < 0,
      this.tick,
      this.reducedMotion
    );

    // 12. Atmospheric Particles (fireflies at dusk/night, leaves/petals/snow/spores)
    for (const pt of this.particles) {
      if (biome.particleKind === 'firefly') {
        if (phase === 'day') continue;
        const glow = !this.reducedMotion && Math.sin(this.tick * 0.16 + pt.phase) > 0;
        if (!glow && !this.reducedMotion) continue;
        pxRect(ctx, pt.x, pt.y, 1, 1, '#fef08a');
      } else if (biome.particleKind === 'leaf') {
        pxRect(ctx, pt.x, pt.y, pt.size, 1, pt.phase % 2 > 1 ? '#e39638' : '#b55628');
      } else if (biome.particleKind === 'petal') {
        pxRect(ctx, pt.x, pt.y, pt.size, 1, '#fbcfe8');
      } else if (biome.particleKind === 'snow') {
        pxRect(ctx, pt.x, pt.y, pt.size, pt.size, '#f8fafc');
      } else if (biome.particleKind === 'spore') {
        pxRect(ctx, pt.x, pt.y, 1, 1, pt.phase % 2 > 1 ? '#5eead4' : '#a7f3d0');
      } else {
        pxRect(ctx, pt.x, pt.y, 1, 1, '#fb923c');
      }
    }

    // Subtle time-of-day glaze on surface sky
    if (sky.ambientTint !== 'rgba(255, 250, 230, 0)') {
      ctx.fillStyle = sky.ambientTint;
      ctx.fillRect(0, 0, W, SURFACE_Y);
    }

    // 13. Topsoil Grass & Root Horizon Band (y: SURFACE_Y .. HORIZON_TOP_H)
    pxRect(ctx, 0, SURFACE_Y, W, 2, biome.grassTop);
    pxRect(ctx, 0, SURFACE_Y + 2, W, 2, biome.grassMid);
    pxRect(ctx, 0, SURFACE_Y + 4, W, HORIZON_TOP_H - (SURFACE_Y + 4), biome.grassDeep);
    for (let x = 2; x < W; x += 6) {
      pxRect(ctx, x, SURFACE_Y - 1, 1, 1, biome.grassTop);
      pxRect(ctx, x + 2, SURFACE_Y + 2, 2, 1, biome.grassTop);
    }

    // 14. Subterranean Cavern Strata (4 layered geological bands)
    for (let layer = 0; layer < 4; layer++) {
      const topY = HORIZON_TOP_H + layer * STRATUM_H;
      const floorY = topY + STRATUM_H - 3;
      const st = biome.strata[layer];
      const locked = !isPro && layer >= 2;

      pxRect(ctx, 0, topY, W, STRATUM_H, st.bg);
      // Subtle masonry brick seams & mineral veins (texture without visual noise)
      ctx.fillStyle = st.brick;
      for (let by = topY + 6; by < floorY; by += 8) {
        const offset = ((by / 8) % 2) * 8;
        for (let bx = offset; bx < W; bx += 16) {
          ctx.fillRect(bx, by, 12, 1);
          ctx.fillRect(bx, by, 1, 6);
        }
      }
      // Mineral flecks
      ctx.fillStyle = st.vein;
      for (let vx = 7; vx < W - 4; vx += 19) {
        ctx.fillRect(vx, topY + 12 + ((vx + layer * 5) % 10), 2, 1);
      }

      // Floor ledge
      pxRect(ctx, 0, floorY, W, 1, st.accent);
      pxRect(ctx, 0, floorY + 1, W, 2, st.vein);

      // Left & right carved timber mine beams
      pxRect(ctx, 4, topY, 3, STRATUM_H, biome.woodDark);
      pxRect(ctx, 5, topY, 1, STRATUM_H, biome.woodMid);
      pxRect(ctx, W - 7, topY, 3, STRATUM_H, biome.woodDark);
      pxRect(ctx, W - 6, topY, 1, STRATUM_H, biome.woodMid);
      // Horizontal mine beam cap
      pxRect(ctx, 4, topY, 10, 2, biome.woodMid);
      pxRect(ctx, W - 14, topY, 10, 2, biome.woodMid);

      // Wall torch / crystal sconce
      const sconceCol = layer < 2 ? '#fbbf24' : st.accent;
      pxRect(ctx, 10, topY + 14, 2, 4, biome.woodDark);
      pxRect(ctx, 10, topY + 12, 2, 2, locked ? '#475569' : sconceCol);

      // Dedicated top header band (topY + 2 .. topY + 10): left stratum pill + right Pro lock pill
      const labelW = measurePixelText(st.name, 1, 1) + 6;
      pxRect(ctx, 11, topY + 2, labelW, 9, 'rgba(15, 23, 42, 0.78)');
      drawPixelText(ctx, st.name, 14, topY + 3, locked ? '#94a3b8' : st.accent, undefined, 1, 1);

      // Render interactive folder signposts, hub crystals, ancient tomes & chests in dedicated lower bands
      const items = this.snapshot.landmarks.filter((l) => l.depthLayer === layer);
      for (const lm of items) {
        const lx = Math.round(lm.xNorm * W);
        const isHovered = this.hoveredId === lm.id;
        drawLandmarkSprite(
          ctx,
          lx,
          floorY,
          lm.kind,
          lm.accent,
          lm.lockedByFreeTier,
          isHovered,
          this.tick,
          this.reducedMotion
        );

        // Legible plaque tag (smart ASCII word boundary up to 13 chars + full Unicode/CJK canvas text fallback)
        const cleanLabel = lm.label.replace(/\.md$/i, '').trim();
        const isPureAscii = /^[\x20-\x7E]+$/.test(cleanLabel);
        if (cleanLabel && W >= 210) {
          const textColor = lm.lockedByFreeTier ? '#94a3b8' : '#f5ead7';
          if (isPureAscii) {
            const safeAscii = cleanLabel.replace(/[^A-Za-z0-9 ._-]/g, '').trim();
            let shortTag = safeAscii;
            if (shortTag.length > 13) {
              const firstBreak = shortTag.slice(0, 14).lastIndexOf(' ');
              shortTag = firstBreak >= 4 ? shortTag.slice(0, firstBreak).trim() : shortTag.slice(0, 12).trim();
            }
            if (shortTag) {
              const tw = measurePixelText(shortTag, 1, 1) + 4;
              const tagX = Math.max(12, Math.min(W - tw - 12, lx - Math.floor(tw / 2)));
              pxRect(ctx, tagX, topY + 11, tw, 9, 'rgba(15, 23, 42, 0.80)');
              drawPixelText(ctx, shortTag, tagX + 2, topY + 12, textColor, undefined, 1, 1);
            }
          } else {
            const chars = Array.from(cleanLabel);
            const cjkTag = chars.length > 7 ? `${chars.slice(0, 6).join('')}…` : cleanLabel;
            ctx.save();
            ctx.font = 'bold 7px "Noto Sans CJK SC", "Microsoft YaHei", ui-sans-serif, system-ui, sans-serif';
            ctx.textBaseline = 'top';
            const tw = Math.ceil(ctx.measureText(cjkTag).width) + 6;
            const tagX = Math.max(12, Math.min(W - tw - 12, lx - Math.floor(tw / 2)));
            pxRect(ctx, tagX, topY + 11, tw, 9, 'rgba(15, 23, 42, 0.82)');
            ctx.fillStyle = textColor;
            ctx.fillText(cjkTag, tagX + 3, topY + 12);
            ctx.restore();
          }
        }

        this.hitTargets.push({
          id: lm.id,
          x: lx - 10,
          y: floorY - 17,
          w: 20,
          h: 18,
          title: lm.label,
          subtitle: lm.lockedByFreeTier
            ? `Deep Stratum ${layer + 1} · Pro unlocks deep cavern landmarks`
            : lm.subtitle,
          notePath: lm.lockedByFreeTier ? undefined : lm.notePath,
          actionLabel: lm.lockedByFreeTier ? 'Unlock Pro Biomes & Strata' : 'Open note',
          lockedPro: lm.lockedByFreeTier
        });
      }

      // Tasteful translucent twilight veil on Pro-only deep strata (layers 2 & 3) when Free
      if (locked) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.fillRect(0, topY, W, STRATUM_H);
        const badgeText = W >= 220 ? 'PRO · DEEP STRATUM' : 'PRO';
        const bw = measurePixelText(badgeText, 1, 1) + 8;
        const bx = Math.round(W - bw - 11);
        pxRect(ctx, bx, topY + 2, bw, 9, '#1e293b');
        pxRect(ctx, bx, topY + 2, bw, 1, '#475569');
        drawPixelText(ctx, badgeText, bx + 4, topY + 3, '#fbbf24', undefined, 1, 1);
      }
    }

    // Blit crisp 1:1 buffer onto display canvas with zero interpolation
    const outCtx = this.displayCanvas.getContext('2d');
    if (outCtx) {
      outCtx.imageSmoothingEnabled = false;
      outCtx.clearRect(0, 0, this.displayCanvas.width, this.displayCanvas.height);
      outCtx.drawImage(this.bufferCanvas, 0, 0, this.displayCanvas.width, this.displayCanvas.height);
    }
  }
}
