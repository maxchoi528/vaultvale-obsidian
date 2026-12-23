import { ItemView, Notice, WorkspaceLeaf } from 'obsidian';
import { CozyAudioSynth } from './audio-synth';
import { CampfireFocusController, formatClock } from './focus-timer';
import { isProActive } from './license';
import { BIOMES } from './palettes';
import { renderPostcardDataUrl } from './postcard-export';
import {
  BiomeId,
  CompanionId,
  FocusSessionState,
  HitTarget,
  TimePhaseSetting,
  VaultSnapshot,
  VaultValeSettings
} from './types';
import { WorldRenderer } from './world-renderer';

export const VIEW_TYPE_VAULTVALE = 'vaultvale-world-view';

export interface VaultValeHostBridge {
  getSettings(): VaultValeSettings;
  saveSettings(next: Partial<VaultValeSettings>): Promise<void>;
  rescanVault(): Promise<VaultSnapshot>;
  openNote(notePath: string): Promise<void>;
  openPluginSettings(): void;
}

function createSvgIcon(paths: string[], size = 16): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of paths) {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  }
  return svg;
}

export class VaultValeView extends ItemView {
  private host: VaultValeHostBridge;
  private snapshot: VaultSnapshot;
  private renderer: WorldRenderer | null = null;
  private focusCtrl: CampfireFocusController;
  private audioSynth: CozyAudioSynth;
  private resizeObserver: ResizeObserver | null = null;
  private visibilityHandler: (() => void) | null = null;

  private canvasEl: HTMLCanvasElement | null = null;
  private inspectorTitleEl: HTMLElement | null = null;
  private inspectorMetaEl: HTMLElement | null = null;
  private inspectorBtnEl: HTMLButtonElement | null = null;
  private timerLabelEl: HTMLElement | null = null;
  private timerBtnEl: HTMLButtonElement | null = null;
  private audioBtnEl: HTMLButtonElement | null = null;
  private statChipsEl: HTMLElement | null = null;
  private tierBadgeEl: HTMLElement | null = null;
  private biomeSelectEl: HTMLSelectElement | null = null;
  private selectedTarget: HitTarget | null = null;
  private previewBiome: BiomeId | null = null;
  private previewBiomeTimer: number | null = null;
  private audioPreviewTimer: number | null = null;

  constructor(leaf: WorkspaceLeaf, host: VaultValeHostBridge, initialSnapshot: VaultSnapshot) {
    super(leaf);
    this.host = host;
    this.snapshot = initialSnapshot;
    const settings = host.getSettings();
    this.audioSynth = new CozyAudioSynth();
    this.focusCtrl = new CampfireFocusController(
      settings.focusCompletedSessions,
      settings.focusSparks,
      (fs) => this.handleFocusTick(fs),
      (fs) => {
        void this.handleFocusComplete(fs);
      }
    );
  }

  getViewType(): string {
    return VIEW_TYPE_VAULTVALE;
  }

  getDisplayText(): string {
    return 'VaultVale World';
  }

  getIcon(): string {
    return 'vaultvale-lantern';
  }

  async onOpen(): Promise<void> {
    this.renderShell();
    this.snapshot = await this.host.rescanVault();
    this.syncRenderer();
  }

  async onClose(): Promise<void> {
    if (this.previewBiomeTimer !== null) {
      window.clearTimeout(this.previewBiomeTimer);
      this.previewBiomeTimer = null;
    }
    if (this.audioPreviewTimer !== null) {
      window.clearTimeout(this.audioPreviewTimer);
      this.audioPreviewTimer = null;
    }
    this.previewBiome = null;
    this.renderer?.stopLoop();
    this.audioSynth.stop();
    this.focusCtrl.destroy();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
  }

  async refreshFromVault(): Promise<void> {
    this.snapshot = await this.host.rescanVault();
    this.updateMetricsBar();
    this.syncRenderer();
  }

  toggleFocusSession(): void {
    this.focusCtrl.toggle();
  }

  exportPostcard(): void {
    if (!this.renderer) return;
    const settings = this.host.getSettings();
    const dataUrl = renderPostcardDataUrl(this.renderer, this.snapshot, settings);
    if (!dataUrl) {
      new Notice('Unable to render postcard right now.');
      return;
    }
    const safeVault = (this.snapshot.vaultName || 'vault').toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
    const a = this.contentEl.createEl('a', {
      attr: {
        href: dataUrl,
        download: `vaultvale-${safeVault}-${settings.biome}.png`
      }
    });
    a.click();
    a.remove();
    new Notice('Saved VaultVale pixel postcard PNG.');
  }

  private handleFocusTick(fs: FocusSessionState): void {
    if (this.timerLabelEl) {
      this.timerLabelEl.textContent = formatClock(fs.remainingSeconds);
    }
    if (this.timerBtnEl) {
      this.timerBtnEl.textContent = fs.running ? 'Pause' : 'Focus';
      this.timerBtnEl.classList.toggle('is-active', fs.running);
    }
    this.renderer?.updateData(this.snapshot, this.host.getSettings(), fs);
  }

  private async handleFocusComplete(fs: FocusSessionState): Promise<void> {
    const settings = this.host.getSettings();
    await this.host.saveSettings({
      focusCompletedSessions: fs.completedSessions,
      focusSparks: fs.focusSparks
    });
    if (isProActive(settings.license)) {
      this.audioSynth.playCompletionChime();
    }
    this.updateMetricsBar();
    new Notice(`Campfire Focus complete! Earned sparks (Total: ${fs.focusSparks}).`);
  }

  private renderShell(): void {
    const root = this.contentEl;
    root.empty();
    root.classList.add('vv-root');

    const settings = this.host.getSettings();
    const pro = isProActive(settings.license);

    // 1. Quiet Hearthwood Top HUD Bar (scannable, <= 4 primary groups)
    const hud = root.createDiv({ cls: 'vv-hud' });

    const brandGroup = hud.createDiv({ cls: 'vv-hud-brand' });
    const titleEl = brandGroup.createSpan({ cls: 'vv-title', text: 'VaultVale' });
    titleEl.setAttribute('aria-label', 'VaultVale Pixel Homestead');
    const tierBadge = brandGroup.createSpan({
      cls: pro ? 'vv-tier-pill is-pro' : 'vv-tier-pill',
      text: pro ? 'PRO' : 'FREE'
    });
    tierBadge.title = pro ? settings.license.planLabel : 'Free Core (Meadow + 2 Strata)';
    this.tierBadgeEl = tierBadge;

    this.statChipsEl = hud.createDiv({ cls: 'vv-stat-row' });
    this.updateMetricsBar();

    const controls = hud.createDiv({ cls: 'vv-hud-controls' });

    // Campfire Focus Timer control pill
    const focusGroup = controls.createDiv({ cls: 'vv-focus-pill' });
    focusGroup.appendChild(createSvgIcon(['M12 2c1 4-2 6-2 10a4 4 0 0 0 8 0c0-3-2-5-2-8-2 2-3 4-4-2Z', 'M5 20h14'], 14));
    this.timerLabelEl = focusGroup.createSpan({
      cls: 'vv-timer-readout',
      text: formatClock(this.focusCtrl.getState().remainingSeconds)
    });
    this.timerBtnEl = focusGroup.createEl('button', { cls: 'vv-btn vv-btn-warm', text: 'Focus' });
    this.timerBtnEl.type = 'button';
    this.timerBtnEl.addEventListener('click', () => this.focusCtrl.toggle());

    // Biome selector
    const biomeSel = controls.createEl('select', { cls: 'vv-select' });
    biomeSel.setAttribute('aria-label', 'Select World Biome');
    (Object.keys(BIOMES) as BiomeId[]).forEach((bId) => {
      const b = BIOMES[bId];
      const opt = biomeSel.createEl('option', {
        value: bId,
        text: b.proOnly && !pro ? `${b.name} (Pro)` : b.name
      });
      if (settings.biome === bId) opt.selected = true;
    });
    biomeSel.addEventListener('change', () => {
      void (async () => {
        const chosen = biomeSel.value as BiomeId;
        const curSettings = this.host.getSettings();
        const currentlyPro = isProActive(curSettings.license);
        if (this.previewBiomeTimer !== null) {
          window.clearTimeout(this.previewBiomeTimer);
          this.previewBiomeTimer = null;
        }
        if (BIOMES[chosen].proOnly && !currentlyPro) {
          this.previewBiome = chosen;
          this.syncRenderer();
          new Notice(`Previewing ${BIOMES[chosen].name} for 60s — open Settings to unlock VaultVale Pro permanently.`);
          this.previewBiomeTimer = window.setTimeout(() => {
            this.previewBiome = null;
            this.previewBiomeTimer = null;
            this.syncRenderer();
            new Notice('Biome preview ended. Unlock VaultVale Pro in Settings to keep seasonal biomes.');
          }, 60000);
          return;
        }
        this.previewBiome = null;
        await this.host.saveSettings({ biome: chosen });
        this.syncRenderer();
      })();
    });
    this.biomeSelectEl = biomeSel;

    // Cozy Ambient Synth toggle (Pro, with 15s live preview for Free users)
    this.audioBtnEl = controls.createEl('button', { cls: 'vv-icon-btn' });
    this.audioBtnEl.type = 'button';
    this.audioBtnEl.setAttribute('aria-label', 'Toggle Cozy Hearth Audio');
    this.audioBtnEl.title = pro ? 'Toggle offline hearth & rain audio' : 'Preview Hearth & Rain Audio (15s · Pro)';
    this.audioBtnEl.appendChild(
      createSvgIcon(['M11 5L6 9H2v6h4l5 4V5Z', 'M15.54 8.46a5 5 0 0 1 0 7.07'], 15)
    );
    this.audioBtnEl.addEventListener('click', () => {
      const cur = this.host.getSettings();
      if (this.audioPreviewTimer !== null) {
        window.clearTimeout(this.audioPreviewTimer);
        this.audioPreviewTimer = null;
      }
      if (this.audioSynth.isActive()) {
        this.audioSynth.stop();
        this.audioBtnEl?.classList.remove('is-active');
        return;
      }
      this.audioSynth.start(cur.soundVolume, cur.soundRainMix);
      this.audioBtnEl?.classList.add('is-active');
      if (!isProActive(cur.license)) {
        new Notice('Playing 15s Hearth & Rain audio preview — unlock VaultVale Pro for unlimited playback.');
        this.audioPreviewTimer = window.setTimeout(() => {
          this.audioSynth.stop();
          this.audioBtnEl?.classList.remove('is-active');
          this.audioPreviewTimer = null;
          new Notice('Audio preview ended. Open Settings to unlock VaultVale Pro.');
        }, 15000);
      }
    });

    // Postcard PNG Export button
    const cardBtn = controls.createEl('button', { cls: 'vv-icon-btn' });
    cardBtn.type = 'button';
    cardBtn.setAttribute('aria-label', 'Export Pixel Postcard PNG');
    cardBtn.title = 'Save pixel postcard PNG';
    cardBtn.appendChild(
      createSvgIcon(['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'], 15)
    );
    cardBtn.addEventListener('click', () => this.exportPostcard());

    // Refresh Vault button
    const refreshBtn = controls.createEl('button', { cls: 'vv-icon-btn' });
    refreshBtn.type = 'button';
    refreshBtn.setAttribute('aria-label', 'Rescan Vault Notes');
    refreshBtn.title = 'Rescan vault notes & tasks';
    refreshBtn.appendChild(
      createSvgIcon(['M21 12a9 9 0 1 1-2.64-6.36', 'M21 3v6h-6'], 15)
    );
    refreshBtn.addEventListener('click', () => {
      void this.refreshFromVault();
    });

    // Settings button
    const gearBtn = controls.createEl('button', { cls: 'vv-icon-btn' });
    gearBtn.type = 'button';
    gearBtn.setAttribute('aria-label', 'VaultVale Settings & License');
    gearBtn.title = 'Open VaultVale settings';
    gearBtn.appendChild(
      createSvgIcon(
        [
          'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
          'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.72 0-1.25.4-1.51 1Z'
        ],
        15
      )
    );
    gearBtn.addEventListener('click', () => this.host.openPluginSettings());

    // 2. Central Pixel World Stage (Experience leads)
    const stage = root.createDiv({ cls: 'vv-stage' });
    this.canvasEl = stage.createEl('canvas', { cls: 'vv-canvas' });
    this.canvasEl.setAttribute('tabindex', '0');
    this.canvasEl.setAttribute('aria-label', 'Interactive VaultVale Pixel Homestead and Subterranean Knowledge Cavern');

    this.renderer = new WorldRenderer(
      this.canvasEl,
      this.snapshot,
      settings,
      this.focusCtrl.getState()
    );

    this.canvasEl.addEventListener('pointermove', (ev) => {
      if (!this.renderer || !this.canvasEl) return;
      const hit = this.renderer.hitTestClientPoint(ev.clientX, ev.clientY);
      this.renderer.setHoveredId(hit ? hit.id : null);
      this.canvasEl.style.cursor = hit ? 'pointer' : 'default';
      if (hit) this.showInspector(hit);
    });

    this.canvasEl.addEventListener('pointerleave', () => {
      this.renderer?.setHoveredId(null);
    });

    this.canvasEl.addEventListener('click', (ev) => {
      void (async () => {
        if (!this.renderer) return;
        const hit = this.renderer.hitTestClientPoint(ev.clientX, ev.clientY);
        if (!hit) return;
        this.showInspector(hit);
        if (hit.id === 'campfire') {
          this.focusCtrl.toggle();
          return;
        }
        if (hit.lockedPro) {
          new Notice('Deep Cavern strata (III & IV) unlock with VaultVale Pro.');
          this.host.openPluginSettings();
          return;
        }
        if (hit.notePath) {
          await this.host.openNote(hit.notePath);
        }
      })();
    });

    // 3. Bottom Inspector Bar (Shows clicked/hovered note, folder, crop, or focus hint)
    const inspector = root.createDiv({ cls: 'vv-inspector' });
    const textCol = inspector.createDiv({ cls: 'vv-inspector-copy' });
    this.inspectorTitleEl = textCol.createDiv({
      cls: 'vv-inspector-title',
      text: `${this.snapshot.vaultName} · ${this.snapshot.todayWords} words today`
    });
    this.inspectorMetaEl = textCol.createDiv({
      cls: 'vv-inspector-meta',
      text: 'Hover or click any cottage, crop bed, signpost, or crystal to inspect or open its note.'
    });

    this.inspectorBtnEl = inspector.createEl('button', {
      cls: 'vv-btn vv-btn-primary',
      text: 'Open Note'
    });
    this.inspectorBtnEl.type = 'button';
    this.inspectorBtnEl.hidden = true;
    this.inspectorBtnEl.addEventListener('click', () => {
      void (async () => {
        if (!this.selectedTarget) return;
        if (this.selectedTarget.lockedPro) {
          this.host.openPluginSettings();
          return;
        }
        if (this.selectedTarget.id === 'campfire') {
          this.focusCtrl.toggle();
          return;
        }
        if (this.selectedTarget.notePath) {
          await this.host.openNote(this.selectedTarget.notePath);
        }
      })();
    });

    // Quick-switch pills for Companion & Time-of-Day inside compact footer
    const footerStrip = root.createDiv({ cls: 'vv-subbar' });
    const compWrap = footerStrip.createDiv({ cls: 'vv-subbar-group' });
    compWrap.createSpan({ cls: 'vv-subbar-label', text: 'Companion' });
    (['fox', 'owl', 'wisp', 'cat'] as CompanionId[]).forEach((cid) => {
      const btn = compWrap.createEl('button', {
        cls: settings.companion === cid ? 'vv-chip is-selected' : 'vv-chip',
        text: cid.charAt(0).toUpperCase() + cid.slice(1)
      });
      btn.type = 'button';
      btn.addEventListener('click', () => {
        void (async () => {
          compWrap.querySelectorAll('.vv-chip').forEach((el) => el.classList.remove('is-selected'));
          btn.classList.add('is-selected');
          await this.host.saveSettings({ companion: cid });
          this.syncRenderer();
        })();
      });
    });

    const skyWrap = footerStrip.createDiv({ cls: 'vv-subbar-group' });
    skyWrap.createSpan({ cls: 'vv-subbar-label', text: 'Sky' });
    (['auto', 'dawn', 'day', 'dusk', 'night'] as TimePhaseSetting[]).forEach((tp) => {
      const btn = skyWrap.createEl('button', {
        cls: settings.timeOfDay === tp ? 'vv-chip is-selected' : 'vv-chip',
        text: tp.charAt(0).toUpperCase() + tp.slice(1)
      });
      btn.type = 'button';
      btn.addEventListener('click', () => {
        void (async () => {
          skyWrap.querySelectorAll('.vv-chip').forEach((el) => el.classList.remove('is-selected'));
          btn.classList.add('is-selected');
          await this.host.saveSettings({ timeOfDay: tp });
          this.syncRenderer();
        })();
      });
    });

    // ResizeObserver keeps pixel canvas integer-crisp across sidebar & split-pane drags
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.renderer?.resizeToContainer();
      });
      this.resizeObserver.observe(stage);
    }

    this.visibilityHandler = () => {
      if (document.hidden) {
        this.renderer?.stopLoop();
      } else {
        this.renderer?.startLoop();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);

    this.renderer.startLoop();
  }

  private showInspector(target: HitTarget): void {
    this.selectedTarget = target;
    if (this.inspectorTitleEl) this.inspectorTitleEl.textContent = target.title;
    if (this.inspectorMetaEl) this.inspectorMetaEl.textContent = target.subtitle;
    if (this.inspectorBtnEl) {
      if (target.actionLabel) {
        this.inspectorBtnEl.textContent = target.actionLabel;
        this.inspectorBtnEl.hidden = false;
      } else {
        this.inspectorBtnEl.hidden = true;
      }
    }
  }

  private updateMetricsBar(): void {
    if (!this.statChipsEl) return;
    this.statChipsEl.empty();
    const pills = [
      `${this.snapshot.totalNotes} notes`,
      `${this.snapshot.todayWords} today`,
      `${this.snapshot.streakDays}d streak`,
      `${this.snapshot.completedTasks} tasks`
    ];
    for (const label of pills) {
      this.statChipsEl.createSpan({ cls: 'vv-metric-pill', text: label });
    }
  }

  syncRenderer(nextSnapshot?: VaultSnapshot): void {
    if (nextSnapshot) {
      this.snapshot = nextSnapshot;
    }
    const settings = this.host.getSettings();
    const pro = isProActive(settings.license);
    if (this.tierBadgeEl) {
      this.tierBadgeEl.textContent = pro ? 'PRO' : 'FREE';
      this.tierBadgeEl.classList.toggle('is-pro', pro);
      this.tierBadgeEl.title = pro ? settings.license.planLabel : 'Free Core (Meadow + 2 Strata)';
    }
    if (this.audioBtnEl) {
      this.audioBtnEl.title = pro ? 'Toggle offline hearth & rain audio' : 'Preview Hearth & Rain Audio (15s · Pro)';
    }
    if (!this.selectedTarget && this.inspectorTitleEl) {
      const tierLabel =
        this.snapshot.cottageTier === 3
          ? 'Observatory Manor'
          : this.snapshot.cottageTier === 2
          ? 'Guild Study'
          : 'Starter Cabin';
      this.inspectorTitleEl.textContent = `${this.snapshot.vaultName} · ${this.snapshot.todayWords} words today · ${tierLabel}`;
    }
    const effectiveBiome = !pro && this.previewBiome ? this.previewBiome : settings.biome;
    const renderSettings = effectiveBiome !== settings.biome ? { ...settings, biome: effectiveBiome } : settings;
    if (this.biomeSelectEl) {
      this.biomeSelectEl.value = effectiveBiome;
      Array.from(this.biomeSelectEl.options).forEach((opt) => {
        const b = BIOMES[opt.value as BiomeId];
        if (b) opt.textContent = b.proOnly && !pro ? `${b.name} (Pro)` : b.name;
      });
    }
    this.renderer?.updateData(this.snapshot, renderSettings, this.focusCtrl.getState());
    this.updateMetricsBar();
  }
}
