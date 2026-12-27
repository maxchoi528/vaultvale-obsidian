import { App, Notice, PluginSettingTab, Setting, SettingDefinitionItem, SettingGroupItem, requireApiVersion } from 'obsidian';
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

  private refreshSettingsUI(): void {
    if (requireApiVersion('1.13.0')) {
      this.update();
    } else {
      this.renderLegacy();
    }
  }

  // Declarative Settings API (Obsidian 1.13.0+) for native rendering & settings search indexing.
  getSettingDefinitions(): SettingDefinitionItem[] {
    const settings = this.host.settings;
    const pro = isProActive(settings.license);
    const biomeOptions: Record<string, string> = {};
    (Object.keys(BIOMES) as BiomeId[]).forEach((id) => {
      const b = BIOMES[id];
      biomeOptions[id] = b.proOnly && !pro ? `${b.name} (Pro)` : b.name;
    });

    const items: SettingDefinitionItem[] = [
      {
        type: 'group',
        heading: 'Homestead & Knowledge Cavern',
        items: [
          {
            name: 'Pro License',
            desc: 'Everything runs 100% locally on your vault. Outbound network calls only happen when activating or verifying an optional Gumroad Pro license key.',
            aliases: ['license', 'pro', 'gumroad', 'activate', 'key'],
            render: (setting) => {
              const curPro = isProActive(this.host.settings.license);
              setting.setName(
                curPro
                  ? `Pro Active · ${this.host.settings.license.planLabel}`
                  : 'Gumroad Pro License Key'
              );
              let enteredKey = '';
              setting.addText((text) => {
                text.setPlaceholder('XXXX-XXXX-XXXX-XXXX');
                text.onChange((v) => {
                  enteredKey = v;
                });
              });
              setting.addButton((btn) => {
                btn.setButtonText(curPro ? 'Re-verify' : 'Activate Pro').setCta().onClick(async () => {
                  const res = await activateProLicense(enteredKey, this.host.getGumroadTransport());
                  if (res.ok && res.state) {
                    await this.host.saveAndRefresh({ license: res.state });
                    new Notice(`VaultVale Pro activated (${res.state.planLabel}).`);
                    this.refreshSettingsUI();
                  } else {
                    new Notice(res.error || 'License verification failed.');
                  }
                });
              });
              if (curPro) {
                setting.addButton((btn) => {
                  btn.setButtonText('Deactivate').onClick(async () => {
                    await this.host.saveAndRefresh({
                      license: createFreeLicenseState(),
                      biome: 'meadow'
                    });
                    new Notice('License cleared on this device.');
                    this.refreshSettingsUI();
                  });
                });
              }
            }
          },
          {
            name: 'Upgrade Links',
            desc: 'Unlock all 6 biomes, deep strata mapping, offline hearth & rain audio, custom decor, and 4K watermark-free postcards across 3 devices.',
            visible: () => !isProActive(this.host.settings.license),
            aliases: ['buy', 'lifetime', 'monthly', 'pricing'],
            render: (setting) => {
              const row = setting.controlEl.createDiv({ cls: 'vv-checkout-links' });
              const lifeLink = row.createEl('a', {
                cls: 'vv-checkout-btn is-primary',
                text: 'Get Pro Lifetime (one-time)',
                href: GUMROAD_CONFIG.LIFETIME_CHECKOUT_URL
              });
              lifeLink.target = '_blank';
              lifeLink.rel = 'noopener noreferrer';
              const moLink = row.createEl('a', {
                cls: 'vv-checkout-btn',
                text: 'Get Pro Monthly',
                href: GUMROAD_CONFIG.MONTHLY_CHECKOUT_URL
              });
              moLink.target = '_blank';
              moLink.rel = 'noopener noreferrer';
            }
          },
          {
            name: 'Homestead Biome',
            desc: 'Choose your surface homestead & subterranean cavern palette.',
            aliases: ['theme', 'season', 'palette', 'biome'],
            control: { type: 'dropdown', key: 'biome', options: biomeOptions }
          },
          {
            name: 'Pixel Companion',
            desc: 'Wandering creature beside your campfire and crops.',
            aliases: ['pet', 'fox', 'owl', 'wisp', 'cat'],
            control: {
              type: 'dropdown',
              key: 'companion',
              options: {
                fox: 'Ember Fox',
                owl: 'Barn Owl',
                wisp: 'Moss Wisp',
                cat: 'Slate Cat'
              }
            }
          },
          {
            name: 'Sky Time-of-Day',
            desc: 'Auto follows your local system clock, or pin a specific lighting mood.',
            aliases: ['dawn', 'day', 'dusk', 'night', 'sky'],
            control: {
              type: 'dropdown',
              key: 'timeOfDay',
              options: {
                auto: 'Auto (System Clock)',
                dawn: 'Dawn',
                day: 'Daylight',
                dusk: 'Dusk',
                night: 'Starlit Night'
              }
            }
          },
          {
            name: 'Daily Word Goal',
            desc: 'Controls crop growth rate across your 4 daily homestead garden beds.',
            aliases: ['words', 'goal', 'crop', 'streak'],
            control: { type: 'slider', key: 'dailyWordGoal', min: 100, max: 2000, step: 50 }
          },
          {
            name: 'Hearth & Rain Audio Volume (Pro)',
            desc: 'Adjust offline WebAudio ambient synthesizer volume.',
            aliases: ['audio', 'sound', 'volume', 'rain', 'hearth'],
            control: { type: 'slider', key: 'soundVolumePct', min: 0, max: 100, step: 5 }
          },
          {
            name: 'Homestead Porch Lanterns & Benches (Pro)',
            desc: 'Customize extra courtyard decorations placed beside your cabin.',
            aliases: ['decor', 'lantern', 'bench'],
            control: { type: 'toggle', key: 'lanternDecor' }
          }
        ]
      }
    ];

    const folders = this.host.lastSnapshot.folderNames.slice(0, 12);
    if (folders.length > 0) {
      const folderItems: SettingGroupItem[] = folders.map((folder) => ({
        name: folder,
        desc: 'Pin which geological cavern depth hosts this folder landmark.',
        control: {
          type: 'dropdown',
          key: `folder:${folder}`,
          options: {
            '0': 'Stratum I (Loam)',
            '1': 'Stratum II (Moss)',
            '2': 'Stratum III (Grotto · Pro)',
            '3': 'Stratum IV (Sanctum · Pro)'
          }
        }
      }));
      items.push({
        type: 'group',
        heading: 'Subterranean Folder Stratum Mapping (Pro)',
        items: folderItems
      });
    }

    return items;
  }

  getControlValue(key: string): unknown {
    const s = this.host.settings;
    if (key === 'biome') return s.biome;
    if (key === 'companion') return s.companion;
    if (key === 'timeOfDay') return s.timeOfDay;
    if (key === 'dailyWordGoal') return s.dailyWordGoal;
    if (key === 'soundVolumePct') return Math.round(s.soundVolume * 100);
    if (key === 'lanternDecor') return s.placedDecor.some((d) => d.kind === 'lantern');
    if (key.startsWith('folder:')) {
      const folder = key.slice('folder:'.length);
      const cur = s.customFolderStratums[folder];
      return cur !== undefined ? String(cur) : '0';
    }
    return undefined;
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    const s = this.host.settings;
    const pro = isProActive(s.license);
    if (key === 'biome') {
      const chosen = String(value) as BiomeId;
      if (BIOMES[chosen]?.proOnly && !pro) {
        new Notice(`${BIOMES[chosen].name} requires VaultVale Pro.`);
        this.refreshSettingsUI();
        return;
      }
      await this.host.saveAndRefresh({ biome: chosen });
      return;
    }
    if (key === 'companion') {
      await this.host.saveAndRefresh({ companion: String(value) as CompanionId });
      return;
    }
    if (key === 'timeOfDay') {
      await this.host.saveAndRefresh({ timeOfDay: String(value) as TimePhaseSetting });
      return;
    }
    if (key === 'dailyWordGoal') {
      await this.host.saveAndRefresh({ dailyWordGoal: Number(value) });
      return;
    }
    if (key === 'soundVolumePct') {
      await this.host.saveAndRefresh({ soundVolume: Number(value) / 100 });
      return;
    }
    if (key === 'lanternDecor') {
      const on = Boolean(value);
      if (!pro) {
        new Notice('Custom homestead decor placement unlocks with VaultVale Pro.');
        this.refreshSettingsUI();
        return;
      }
      const others = s.placedDecor.filter((d) => d.kind !== 'lantern');
      if (on) others.push({ id: 'decor-lantern', kind: 'lantern', xNorm: 0.14 });
      await this.host.saveAndRefresh({ placedDecor: others });
      return;
    }
    if (key.startsWith('folder:')) {
      const folder = key.slice('folder:'.length);
      if (!pro) {
        new Notice('Custom folder stratum mapping unlocks with VaultVale Pro.');
        this.refreshSettingsUI();
        return;
      }
      const nextMap = { ...s.customFolderStratums, [folder]: Number(value) as 0 | 1 | 2 | 3 };
      await this.host.saveAndRefresh({ customFolderStratums: nextMap });
    }
  }

  // Fallback imperative renderer for Obsidian versions prior to 1.13.0 (minAppVersion: 1.7.2).
  display(): void {
    this.renderLegacy();
  }

  private renderLegacy(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass('vv-settings');

    const settings = this.host.settings;
    const pro = isProActive(settings.license);

    new Setting(containerEl)
      .setName('Homestead & Knowledge Cavern')
      .setHeading();
    containerEl.createEl('p', {
      cls: 'vv-settings-intro',
      text: 'Everything runs 100% locally on your vault. Outbound network calls only happen when activating or verifying an optional Gumroad Pro license key.'
    });

    // 1. Pro License Card inside Settings (transparent, zero popups elsewhere)
    const licBox = containerEl.createDiv({ cls: 'vv-license-panel' });
    licBox.createDiv({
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
            this.renderLegacy();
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
            this.renderLegacy();
          });
        });
    } else {
      const linkRow = licBox.createDiv({ cls: 'vv-checkout-links' });
      const lifeLink = linkRow.createEl('a', {
        cls: 'vv-checkout-btn is-primary',
        text: 'Get Pro Lifetime (one-time)',
        href: GUMROAD_CONFIG.LIFETIME_CHECKOUT_URL
      });
      lifeLink.target = '_blank';
      lifeLink.rel = 'noopener noreferrer';

      const moLink = linkRow.createEl('a', {
        cls: 'vv-checkout-btn',
        text: 'Get Pro Monthly',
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
    const folders = this.host.lastSnapshot.folderNames.slice(0, 12);
    if (folders.length > 0) {
      new Setting(containerEl)
        .setName('Subterranean Folder Stratum Mapping (Pro)')
        .setHeading();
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
