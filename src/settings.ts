import { App, Notice, PluginSettingTab, Setting } from 'obsidian';
import {
  GUMROAD_CONFIG,
  GumroadTransport,
  activateProLicense,
  createFreeLicenseState,
  isProActive
} from './license';
import { BIOMES } from './palettes';
import {
  BiomeId,
  CompanionId,
  TimePhaseSetting,
  VaultSnapshot,
  VaultValeSettings
} from './types';

export interface VaultValeSettingsHost {
  settings: VaultValeSettings;
  lastSnapshot: VaultSnapshot;
  saveAndRefresh(next: Partial<VaultValeSettings>): Promise<void>;
  getGumroadTransport(): GumroadTransport;
}

export class VaultValeSettingTab extends PluginSettingTab {
  private host: VaultValeSettingsHost;

  constructor(app: App, plugin: never, host: VaultValeSettingsHost) {
    super(app, plugin);
    this.host = host;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass('vv-settings');

    const settings = this.host.settings;
    const pro = isProActive(settings.license);

    containerEl.createEl('h2', { text: 'VaultVale — Homestead & Knowledge Cavern' });
    containerEl.createEl('p', {
      cls: 'vv-settings-intro',
      text: 'Everything runs 100% locally on your vault. Outbound network calls only happen when activating or verifying an optional Gumroad Pro license key.'
    });

    // 1. Pro License Card inside Settings (transparent, zero popups elsewhere)
    const licBox = containerEl.createDiv({ cls: 'vv-license-panel' });
    licBox.createEl('div', {
      cls: 'vv-license-status',
      text: pro
        ? `Pro Active · ${settings.license.planLabel}${settings.license.email ? ` (${settings.license.email})` : ''}`
        : 'Free Core Active · Spring Meadow + Top 2 Strata + Postcard Export'
    });

    let enteredKey = '';
    new Setting(licBox)
      .setName('Gumroad Pro License Key')
      .setDesc(
        pro
          ? 'All 6 biomes, unlimited deep strata mapping, offline WebAudio soundscape, custom decor, and 4K watermark-free postcards are unlocked.'
          : 'Unlocks all 6 biomes, custom folder-to-stratum mapping, offline campfire & rain WebAudio synth, homestead decor, and 4K watermark-free postcards across 3 devices.'
      )
      .addText((text) => {
        text.setPlaceholder('XXXX-XXXX-XXXX-XXXX');
        text.onChange((v) => {
          enteredKey = v;
        });
      })
      .addButton((btn) => {
        btn.setButtonText(pro ? 'Re-verify' : 'Activate Pro').setCta().onClick(async () => {
          const res = await activateProLicense(enteredKey, this.host.getGumroadTransport());
          if (res.ok && res.state) {
            await this.host.saveAndRefresh({ license: res.state });
            new Notice(`VaultVale Pro activated (${res.state.planLabel}).`);
            this.display();
          } else {
            new Notice(res.error || 'License verification failed.');
          }
        });
      });

    if (pro) {
      new Setting(licBox)
        .setName('Deactivate Device License')
        .setDesc('Revert this device back to Free Core mode.')
        .addButton((btn) => {
          btn.setButtonText('Deactivate').onClick(async () => {
            await this.host.saveAndRefresh({
              license: createFreeLicenseState(),
              biome: 'meadow'
            });
            new Notice('License cleared on this device.');
            this.display();
          });
        });
    } else {
      const linkRow = licBox.createDiv({ cls: 'vv-checkout-links' });
      const lifeLink = linkRow.createEl('a', {
        cls: 'vv-checkout-btn is-primary',
        text: 'Get Pro Lifetime ($14.90 one-time)',
        href: GUMROAD_CONFIG.LIFETIME_CHECKOUT_URL
      });
      lifeLink.target = '_blank';
      lifeLink.rel = 'noopener noreferrer';

      const moLink = linkRow.createEl('a', {
        cls: 'vv-checkout-btn',
        text: 'Get Pro Monthly ($3.99/mo)',
        href: GUMROAD_CONFIG.MONTHLY_CHECKOUT_URL
      });
      moLink.target = '_blank';
      moLink.rel = 'noopener noreferrer';
    }

    // 2. World Customization
    new Setting(containerEl)
      .setName('Homestead Biome')
      .setDesc('Choose your surface homestead & subterranean cavern palette.')
      .addDropdown((drop) => {
        (Object.keys(BIOMES) as BiomeId[]).forEach((id) => {
          const b = BIOMES[id];
          drop.addOption(id, b.proOnly && !pro ? `${b.name} (Pro)` : b.name);
        });
        drop.setValue(settings.biome);
        drop.onChange(async (val) => {
          const chosen = val as BiomeId;
          if (BIOMES[chosen].proOnly && !pro) {
            drop.setValue(settings.biome);
            new Notice(`${BIOMES[chosen].name} requires VaultVale Pro.`);
            return;
          }
          await this.host.saveAndRefresh({ biome: chosen });
        });
      });

    new Setting(containerEl)
      .setName('Pixel Companion')
      .setDesc('Wandering creature beside your campfire and crops.')
      .addDropdown((drop) => {
        drop.addOption('fox', 'Ember Fox');
        drop.addOption('owl', 'Barn Owl');
        drop.addOption('wisp', 'Moss Wisp');
        drop.addOption('cat', 'Slate Cat');
        drop.setValue(settings.companion);
        drop.onChange(async (val) => {
          await this.host.saveAndRefresh({ companion: val as CompanionId });
        });
      });

    new Setting(containerEl)
      .setName('Sky Time-of-Day')
      .setDesc('Auto follows your local system clock, or pin a specific lighting mood.')
      .addDropdown((drop) => {
        drop.addOption('auto', 'Auto (System Clock)');
        drop.addOption('dawn', 'Dawn');
        drop.addOption('day', 'Daylight');
        drop.addOption('dusk', 'Dusk');
        drop.addOption('night', 'Starlit Night');
        drop.setValue(settings.timeOfDay);
        drop.onChange(async (val) => {
          await this.host.saveAndRefresh({ timeOfDay: val as TimePhaseSetting });
        });
      });

    new Setting(containerEl)
      .setName('Daily Word Goal')
      .setDesc('Controls crop growth rate across your 4 daily homestead garden beds.')
      .addSlider((sl) => {
        sl.setLimits(100, 2000, 50)
          .setValue(settings.dailyWordGoal)
          .setDynamicTooltip()
          .onChange(async (val) => {
            await this.host.saveAndRefresh({ dailyWordGoal: val });
          });
      });

    // 3. Pro Homestead Decor & Audio Mix
    new Setting(containerEl)
      .setName('Hearth & Rain Audio Volume (Pro)')
      .setDesc('Adjust offline WebAudio ambient synthesizer volume.')
      .addSlider((sl) => {
        sl.setLimits(0, 100, 5)
          .setValue(Math.round(settings.soundVolume * 100))
          .setDynamicTooltip()
          .onChange(async (val) => {
            await this.host.saveAndRefresh({ soundVolume: val / 100 });
          });
      });

    new Setting(containerEl)
      .setName('Homestead Porch Lanterns & Benches (Pro)')
      .setDesc('Customize extra courtyard decorations placed beside your cabin.')
      .addToggle((tog) => {
        tog.setValue(settings.placedDecor.some((d) => d.kind === 'lantern'));
        tog.onChange(async (on) => {
          if (!pro) {
            tog.setValue(false);
            new Notice('Custom homestead decor placement unlocks with VaultVale Pro.');
            return;
          }
          const others = settings.placedDecor.filter((d) => d.kind !== 'lantern');
          if (on) others.push({ id: 'decor-lantern', kind: 'lantern', xNorm: 0.14 });
          await this.host.saveAndRefresh({ placedDecor: others });
        });
      });

    // 4. Pro Folder-to-Stratum Mapping
    const folders = this.host.lastSnapshot.folderNames.slice(0, 4);
    if (folders.length > 0) {
      containerEl.createEl('h3', { text: 'Subterranean Folder Stratum Mapping (Pro)' });
      for (const folder of folders) {
        new Setting(containerEl)
          .setName(folder)
          .setDesc('Pin which geological cavern depth hosts this folder landmark.')
          .addDropdown((drop) => {
            drop.addOption('0', 'Stratum I (Loam)');
            drop.addOption('1', 'Stratum II (Moss)');
            drop.addOption('2', 'Stratum III (Grotto · Pro)');
            drop.addOption('3', 'Stratum IV (Sanctum · Pro)');
            const cur = settings.customFolderStratums[folder];
            drop.setValue(cur !== undefined ? String(cur) : '0');
            drop.onChange(async (val) => {
              if (!pro) {
                new Notice('Custom folder stratum mapping unlocks with VaultVale Pro.');
                drop.setValue('0');
                return;
              }
              const nextMap = { ...settings.customFolderStratums, [folder]: Number(val) as 0 | 1 | 2 | 3 };
              await this.host.saveAndRefresh({ customFolderStratums: nextMap });
            });
          });
      }
    }
  }
}
