import { Notice, Plugin, TAbstractFile, addIcon, requestUrl } from 'obsidian';
import { GumroadTransport, createFreeLicenseState, maybeSilentReverify } from './license';
import { VaultValeSettingTab, VaultValeSettingsHost } from './settings';
import { VaultSnapshot, VaultValeSettings } from './types';
import { scanObsidianVault } from './vault-scanner';
import { VIEW_TYPE_VAULTVALE, VaultValeHostBridge, VaultValeView } from './view';

export const DEFAULT_SETTINGS: VaultValeSettings = {
  biome: 'meadow',
  companion: 'fox',
  timeOfDay: 'auto',
  dailyWordGoal: 400,
  ambientSoundEnabled: false,
  soundRainMix: 0.45,
  soundVolume: 0.35,
  customFolderStratums: {},
  focusCompletedSessions: 0,
  focusSparks: 0,
  placedDecor: [{ id: 'decor-planter', kind: 'planter', xNorm: 0.38 }],
  license: createFreeLicenseState()
};

const LANTERN_SVG = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M9 4h6" />
  <path d="M12 2v2" />
  <rect x="6" y="7" width="12" height="12" rx="2" />
  <path d="M12 10c1 2-1.5 3-1 5a2 2 0 0 0 3 0c.5-2-1-3-2-5Z" />
  <path d="M5 19h14" />
</svg>
`;

export default class VaultValePlugin extends Plugin implements VaultValeSettingsHost, VaultValeHostBridge {
  settings: VaultValeSettings = { ...DEFAULT_SETTINGS };
  lastSnapshot: VaultSnapshot = {
    vaultName: 'Vault',
    totalNotes: 0,
    totalWords: 0,
    todayWords: 0,
    completedTasks: 0,
    openTasks: 0,
    streakDays: 0,
    cottageTier: 1,
    deepestLayerUnlocked: 2,
    crops: [],
    landmarks: [],
    folderNames: [],
    scannedAt: 0
  };
  private scanDebounceTimer: number | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    addIcon('vaultvale-lantern', LANTERN_SVG);

    this.registerView(VIEW_TYPE_VAULTVALE, (leaf) => {
      return new VaultValeView(leaf, this, this.lastSnapshot);
    });

    this.addRibbonIcon('vaultvale-lantern', 'Open VaultVale World', () => {
      void this.activateWorldView();
    });

    this.addCommand({
      id: 'open-vaultvale-world',
      name: 'Open Homestead & Subterranean Cavern',
      callback: () => void this.activateWorldView()
    });

    this.addCommand({
      id: 'toggle-campfire-focus',
      name: 'Start / Pause Campfire Focus Timer',
      callback: async () => {
        await this.activateWorldView();
        this.getActiveViews().forEach((v) => v.toggleFocusSession());
      }
    });

    this.addCommand({
      id: 'export-vaultvale-postcard',
      name: 'Export Knowledge World Pixel Postcard PNG',
      callback: async () => {
        await this.activateWorldView();
        this.getActiveViews().forEach((v) => v.exportPostcard());
      }
    });

    this.addSettingTab(new VaultValeSettingTab(this.app, this as never, this));

    // Refresh world automatically when vault notes change (debounced)
    const scheduleRescan = (_file?: TAbstractFile) => {
      if (this.scanDebounceTimer !== null) {
        window.clearTimeout(this.scanDebounceTimer);
      }
      this.scanDebounceTimer = window.setTimeout(() => {
        void this.rescanVault().then(() => {
          this.getActiveViews().forEach((v) => v.syncRenderer(this.lastSnapshot));
        });
      }, 650);
    };

    this.registerEvent(this.app.vault.on('modify', scheduleRescan));
    this.registerEvent(this.app.vault.on('create', scheduleRescan));
    this.registerEvent(this.app.vault.on('delete', scheduleRescan));
    this.registerEvent(this.app.vault.on('rename', scheduleRescan));

    this.app.workspace.onLayoutReady(() => {
      void this.rescanVault();
      void maybeSilentReverify(this.settings.license, this.getGumroadTransport()).then((nextLic) => {
        if (nextLic.verifiedAt !== this.settings.license.verifiedAt || nextLic.active !== this.settings.license.active) {
          this.settings.license = nextLic;
          void this.saveData(this.settings);
          this.getActiveViews().forEach((v) => v.syncRenderer(this.lastSnapshot));
        }
      });
    });
  }

  onunload(): void {
    if (this.scanDebounceTimer !== null) {
      window.clearTimeout(this.scanDebounceTimer);
      this.scanDebounceTimer = null;
    }
  }

  getSettings(): VaultValeSettings {
    return this.settings;
  }

  async saveSettings(next: Partial<VaultValeSettings>): Promise<void> {
    this.settings = { ...this.settings, ...next };
    await this.saveData(this.settings);
  }

  async saveAndRefresh(next: Partial<VaultValeSettings>): Promise<void> {
    await this.saveSettings(next);
    await this.rescanVault();
    this.getActiveViews().forEach((v) => v.syncRenderer(this.lastSnapshot));
  }

  async rescanVault(): Promise<VaultSnapshot> {
    this.lastSnapshot = await scanObsidianVault(this.app, this.settings);
    return this.lastSnapshot;
  }

  async openNote(notePath: string): Promise<void> {
    if (!notePath) return;
    try {
      await this.app.workspace.openLinkText(notePath, '', false);
    } catch {
      new Notice(`Could not locate note: ${notePath}`);
    }
  }

  openPluginSettings(): void {
    const appWithSettings = this.app as unknown as {
      setting?: { open(): void; openTabById(id: string): void };
    };
    if (appWithSettings.setting) {
      appWithSettings.setting.open();
      appWithSettings.setting.openTabById(this.manifest.id);
    }
  }

  getGumroadTransport(): GumroadTransport {
    return {
      async postForm(url: string, body: string): Promise<Record<string, unknown>> {
        if (typeof requestUrl === 'function') {
          const res = await requestUrl({
            url,
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body,
            throw: false
          });
          return (res.json || JSON.parse(res.text || '{}')) as Record<string, unknown>;
        }
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body
        });
        return (await res.json()) as Record<string, unknown>;
      }
    };
  }

  private getActiveViews(): VaultValeView[] {
    return this.app.workspace
      .getLeavesOfType(VIEW_TYPE_VAULTVALE)
      .map((leaf) => leaf.view)
      .filter((v): v is VaultValeView => v instanceof VaultValeView);
  }

  async activateWorldView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_VAULTVALE);
    if (existing.length > 0) {
      await this.app.workspace.revealLeaf(existing[0]);
      return;
    }
    const rightLeaf = this.app.workspace.getRightLeaf(false) || this.app.workspace.getLeaf(true);
    await rightLeaf.setViewState({ type: VIEW_TYPE_VAULTVALE, active: true });
    await this.app.workspace.revealLeaf(rightLeaf);
  }

  private async loadSettings(): Promise<void> {
    const raw = (await this.loadData()) as Partial<VaultValeSettings> | null;
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...(raw || {}),
      license: {
        ...createFreeLicenseState(),
        ...(raw?.license || {})
      }
    };
  }
}
