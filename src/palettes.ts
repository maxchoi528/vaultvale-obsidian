import { BiomeId, ResolvedTimePhase } from './types';

export interface SkyPalette {
  bands: [string, string, string, string];
  sunOrMoon: string;
  starAlpha: number;
  cloudLight: string;
  cloudShadow: string;
  mtnFar: string;
  mtnNear: string;
  ambientTint: string;
  windowGlow: string;
}

export interface BiomeDefinition {
  id: BiomeId;
  name: string;
  subtitle: string;
  proOnly: boolean;
  particleKind: 'firefly' | 'leaf' | 'petal' | 'snow' | 'spore' | 'ember';
  skies: Record<ResolvedTimePhase, SkyPalette>;
  treeDark: string;
  treeMid: string;
  treeLight: string;
  grassTop: string;
  grassMid: string;
  grassDeep: string;
  woodDark: string;
  woodMid: string;
  woodLight: string;
  roofDark: string;
  roofMid: string;
  roofLight: string;
  strata: [
    { name: string; bg: string; brick: string; vein: string; accent: string },
    { name: string; bg: string; brick: string; vein: string; accent: string },
    { name: string; bg: string; brick: string; vein: string; accent: string },
    { name: string; bg: string; brick: string; vein: string; accent: string }
  ];
}

export const BIOMES: Record<BiomeId, BiomeDefinition> = {
  meadow: {
    id: 'meadow',
    name: 'Sunlit Clover Meadow',
    subtitle: 'Free · Cedar homestead & mossy loam strata',
    proOnly: false,
    particleKind: 'firefly',
    skies: {
      dawn: {
        bands: ['#293456', '#565980', '#b16b6c', '#e6a874'],
        sunOrMoon: '#fde68a',
        starAlpha: 0.25,
        cloudLight: '#f4cbb0',
        cloudShadow: '#a37882',
        mtnFar: '#465173',
        mtnNear: '#314459',
        ambientTint: 'rgba(255, 198, 138, 0.08)',
        windowGlow: '#fbbf24'
      },
      day: {
        bands: ['#4a82b5', '#689fd0', '#94c3e3', '#c8e4ef'],
        sunOrMoon: '#fef08a',
        starAlpha: 0,
        cloudLight: '#fcfaf4',
        cloudShadow: '#c7dceb',
        mtnFar: '#597ea1',
        mtnNear: '#40657d',
        ambientTint: 'rgba(255, 250, 230, 0)',
        windowGlow: '#f5c76b'
      },
      dusk: {
        bands: ['#1b253d', '#343b5e', '#7c4d66', '#d17b58'],
        sunOrMoon: '#fdba74',
        starAlpha: 0.55,
        cloudLight: '#e39a7d',
        cloudShadow: '#694e6b',
        mtnFar: '#2e3852',
        mtnNear: '#222d40',
        ambientTint: 'rgba(234, 120, 62, 0.1)',
        windowGlow: '#fb923c'
      },
      night: {
        bands: ['#111827', '#172235', '#213049', '#2d3d59'],
        sunOrMoon: '#f5ead6',
        starAlpha: 0.95,
        cloudLight: '#475978',
        cloudShadow: '#2b384f',
        mtnFar: '#192438',
        mtnNear: '#131d2d',
        ambientTint: 'rgba(16, 24, 42, 0.16)',
        windowGlow: '#fbbf24'
      }
    },
    treeDark: '#204535',
    treeMid: '#376c47',
    treeLight: '#689d58',
    grassTop: '#89b355',
    grassMid: '#4f8342',
    grassDeep: '#335933',
    woodDark: '#3d2417',
    woodMid: '#70452a',
    woodLight: '#b97e4a',
    roofDark: '#5b2b2b',
    roofMid: '#8a413b',
    roofLight: '#ba614f',
    strata: [
      { name: 'I · LOAM', bg: '#3e2920', brick: '#54382b', vein: '#2c1c16', accent: '#86ab54' },
      { name: 'II · MOSS', bg: '#283635', brick: '#354946', vein: '#1c2726', accent: '#4ade80' },
      { name: 'III · GROTTO', bg: '#1e2b3e', brick: '#293a54', vein: '#151e2d', accent: '#38bdf8' },
      { name: 'IV · SANCTUM', bg: '#1a1a2e', brick: '#262542', vein: '#121121', accent: '#a78bfa' }
    ]
  },

  autumn: {
    id: 'autumn',
    name: 'Amber Harvest Orchard',
    subtitle: 'Pro · Russet maples & golden sandstone vaults',
    proOnly: true,
    particleKind: 'leaf',
    skies: {
      dawn: {
        bands: ['#382c47', '#6f4b5e', '#bf6c55', '#ecab69'],
        sunOrMoon: '#fde68a',
        starAlpha: 0.2,
        cloudLight: '#f6d2b2',
        cloudShadow: '#9e6865',
        mtnFar: '#594256',
        mtnNear: '#403142',
        ambientTint: 'rgba(245, 158, 66, 0.08)',
        windowGlow: '#fbbf24'
      },
      day: {
        bands: ['#4b7a9e', '#6e9ab8', '#9ec0cf', '#dfd9c4'],
        sunOrMoon: '#fef08a',
        starAlpha: 0,
        cloudLight: '#faf5eb',
        cloudShadow: '#c7cfd1',
        mtnFar: '#6e7382',
        mtnNear: '#4f515e',
        ambientTint: 'rgba(245, 198, 120, 0.05)',
        windowGlow: '#f59e0b'
      },
      dusk: {
        bands: ['#231e33', '#493148', '#8f4749', '#d87d4a'],
        sunOrMoon: '#fb923c',
        starAlpha: 0.5,
        cloudLight: '#e39a6d',
        cloudShadow: '#6b434f',
        mtnFar: '#3d2a3d',
        mtnNear: '#2b1e2e',
        ambientTint: 'rgba(217, 119, 6, 0.1)',
        windowGlow: '#fbbf24'
      },
      night: {
        bands: ['#171524', '#221f33', '#2e2942', '#3d334c'],
        sunOrMoon: '#f5e1bd',
        starAlpha: 0.9,
        cloudLight: '#5c4e6b',
        cloudShadow: '#382f47',
        mtnFar: '#261f33',
        mtnNear: '#1b1726',
        ambientTint: 'rgba(30, 20, 40, 0.14)',
        windowGlow: '#f59e0b'
      }
    },
    treeDark: '#6b2f1f',
    treeMid: '#b55628',
    treeLight: '#e39638',
    grassTop: '#ca8a3a',
    grassMid: '#8a5b2b',
    grassDeep: '#5c3b1e',
    woodDark: '#3b2116',
    woodMid: '#6e3f27',
    woodLight: '#b57441',
    roofDark: '#3f2e3b',
    roofMid: '#634452',
    roofLight: '#8c6170',
    strata: [
      { name: 'I · OCHRE', bg: '#472d1e', brick: '#613e28', vein: '#331f14', accent: '#f59e0b' },
      { name: 'II · SHALE', bg: '#382f2d', brick: '#4c3f3d', vein: '#27201e', accent: '#fb923c' },
      { name: 'III · PYRITE', bg: '#272936', brick: '#35384a', vein: '#1b1c26', accent: '#facc15' },
      { name: 'IV · HEARTH', bg: '#1c1824', brick: '#2a2336', vein: '#120f17', accent: '#f472b6' }
    ]
  },

  blossom: {
    id: 'blossom',
    name: 'Dawn Petal Terrace',
    subtitle: 'Pro · Blossom grove & luminous jade grotto',
    proOnly: true,
    particleKind: 'petal',
    skies: {
      dawn: {
        bands: ['#3b406b', '#6d628c', '#c77f8e', '#f5c2a8'],
        sunOrMoon: '#fef3c7',
        starAlpha: 0.2,
        cloudLight: '#fce7e1',
        cloudShadow: '#be91a6',
        mtnFar: '#5b5a82',
        mtnNear: '#404569',
        ambientTint: 'rgba(244, 168, 184, 0.08)',
        windowGlow: '#fde047'
      },
      day: {
        bands: ['#5d93bd', '#7fb3d5', '#aed6e8', '#e6eff0'],
        sunOrMoon: '#fef9c3',
        starAlpha: 0,
        cloudLight: '#ffffff',
        cloudShadow: '#cedee8',
        mtnFar: '#7090ad',
        mtnNear: '#516e8a',
        ambientTint: 'rgba(255, 240, 245, 0.03)',
        windowGlow: '#fbbf24'
      },
      dusk: {
        bands: ['#232744', '#473e66', '#915878', '#d99384'],
        sunOrMoon: '#fed7aa',
        starAlpha: 0.5,
        cloudLight: '#e6b2b0',
        cloudShadow: '#6d547a',
        mtnFar: '#393657',
        mtnNear: '#282742',
        ambientTint: 'rgba(219, 128, 152, 0.1)',
        windowGlow: '#fbbf24'
      },
      night: {
        bands: ['#151a2e', '#1f2640', '#2b3454', '#3b4166'],
        sunOrMoon: '#f7eee0',
        starAlpha: 0.92,
        cloudLight: '#5a5f82',
        cloudShadow: '#343954',
        mtnFar: '#222842',
        mtnNear: '#191f33',
        ambientTint: 'rgba(25, 28, 52, 0.14)',
        windowGlow: '#fbbf24'
      }
    },
    treeDark: '#8c3d59',
    treeMid: '#cc6f8a',
    treeLight: '#f2adc0',
    grassTop: '#7eb366',
    grassMid: '#4c8049',
    grassDeep: '#325937',
    woodDark: '#3f2620',
    woodMid: '#73493b',
    woodLight: '#ba836e',
    roofDark: '#26424a',
    roofMid: '#375d66',
    roofLight: '#53848c',
    strata: [
      { name: 'I · SILT', bg: '#382a27', brick: '#4d3a36', vein: '#271c1a', accent: '#f4a2b8' },
      { name: 'II · JADE', bg: '#1e3536', brick: '#2a4a4b', vein: '#142425', accent: '#34d399' },
      { name: 'III · QUARTZ', bg: '#23283d', brick: '#313754', vein: '#181b2b', accent: '#93c5fd' },
      { name: 'IV · OPAL', bg: '#1e1930', brick: '#2b2445', vein: '#131021', accent: '#c084fc' }
    ]
  },

  winter: {
    id: 'winter',
    name: 'Starlit Frost Hearth',
    subtitle: 'Pro · Alpine snowdrifts & glacial prism caves',
    proOnly: true,
    particleKind: 'snow',
    skies: {
      dawn: {
        bands: ['#23324d', '#3e5375', '#7f809e', '#d6b6ac'],
        sunOrMoon: '#fef3c7',
        starAlpha: 0.35,
        cloudLight: '#edd9d3',
        cloudShadow: '#8894ad',
        mtnFar: '#536785',
        mtnNear: '#394b69',
        ambientTint: 'rgba(219, 234, 254, 0.06)',
        windowGlow: '#fbbf24'
      },
      day: {
        bands: ['#49789e', '#6f9bbd', '#9fc2d9', '#dbeaf0'],
        sunOrMoon: '#fefce8',
        starAlpha: 0,
        cloudLight: '#ffffff',
        cloudShadow: '#bfd3e0',
        mtnFar: '#7b99b3',
        mtnNear: '#587894',
        ambientTint: 'rgba(224, 242, 254, 0.04)',
        windowGlow: '#fb923c'
      },
      dusk: {
        bands: ['#162136', '#253957', '#445c7d', '#947e8e'],
        sunOrMoon: '#fde68a',
        starAlpha: 0.65,
        cloudLight: '#bfa8b8',
        cloudShadow: '#495a78',
        mtnFar: '#324461',
        mtnNear: '#23324a',
        ambientTint: 'rgba(56, 189, 248, 0.07)',
        windowGlow: '#fbbf24'
      },
      night: {
        bands: ['#0f1726', '#152236', '#1d324a', '#29485e'],
        sunOrMoon: '#e0f2fe',
        starAlpha: 0.98,
        cloudLight: '#4e6c8a',
        cloudShadow: '#2b4059',
        mtnFar: '#1e3047',
        mtnNear: '#152336',
        ambientTint: 'rgba(52, 211, 153, 0.06)',
        windowGlow: '#fbbf24'
      }
    },
    treeDark: '#1f3e45',
    treeMid: '#326066',
    treeLight: '#cfe6ec',
    grassTop: '#e6f1f5',
    grassMid: '#9eb8c9',
    grassDeep: '#617a8f',
    woodDark: '#33221a',
    woodMid: '#5e3f30',
    woodLight: '#9c6f53',
    roofDark: '#26354a',
    roofMid: '#3a516e',
    roofLight: '#d9ebf2',
    strata: [
      { name: 'I · FROST', bg: '#263447', brick: '#344761', vein: '#1b2533', accent: '#bae6fd' },
      { name: 'II · SLATE', bg: '#1e2c3d', brick: '#2a3e54', vein: '#151e2b', accent: '#38bdf8' },
      { name: 'III · GLACIER', bg: '#17293b', brick: '#203952', vein: '#0f1c29', accent: '#67e8f9' },
      { name: 'IV · AURORA', bg: '#141e30', brick: '#1d2d45', vein: '#0c1321', accent: '#34d399' }
    ]
  },

  mycelium: {
    id: 'mycelium',
    name: 'Luminous Spore Grotto',
    subtitle: 'Pro · Twilight canopy & bioluminescent cavern',
    proOnly: true,
    particleKind: 'spore',
    skies: {
      dawn: {
        bands: ['#182638', '#294052', '#47686e', '#789e91'],
        sunOrMoon: '#a7f3d0',
        starAlpha: 0.4,
        cloudLight: '#93bfb3',
        cloudShadow: '#425b63',
        mtnFar: '#27404a',
        mtnNear: '#1b2e38',
        ambientTint: 'rgba(52, 211, 153, 0.08)',
        windowGlow: '#5eead4'
      },
      day: {
        bands: ['#234254', '#335d6b', '#4d828a', '#7eb0ad'],
        sunOrMoon: '#ccfbf1',
        starAlpha: 0.1,
        cloudLight: '#bfe0da',
        cloudShadow: '#5f878a',
        mtnFar: '#32545c',
        mtnNear: '#223d45',
        ambientTint: 'rgba(45, 212, 191, 0.05)',
        windowGlow: '#fbbf24'
      },
      dusk: {
        bands: ['#121d2b', '#1c3142', '#2f525c', '#4f7a73'],
        sunOrMoon: '#99f6e4',
        starAlpha: 0.65,
        cloudLight: '#6ca199',
        cloudShadow: '#2b4752',
        mtnFar: '#1e3540',
        mtnNear: '#152630',
        ambientTint: 'rgba(56, 189, 248, 0.08)',
        windowGlow: '#5eead4'
      },
      night: {
        bands: ['#0d1420', '#122030', '#193040', '#23424d'],
        sunOrMoon: '#a5f3fc',
        starAlpha: 0.95,
        cloudLight: '#365866',
        cloudShadow: '#1e3340',
        mtnFar: '#162836',
        mtnNear: '#101d29',
        ambientTint: 'rgba(16, 185, 129, 0.1)',
        windowGlow: '#5eead4'
      }
    },
    treeDark: '#16383b',
    treeMid: '#235e5c',
    treeLight: '#5eead4',
    grassTop: '#34d399',
    grassMid: '#1f6e5c',
    grassDeep: '#154741',
    woodDark: '#262133',
    woodMid: '#463d5c',
    woodLight: '#756894',
    roofDark: '#1b3e4a',
    roofMid: '#28606e',
    roofLight: '#45a1a6',
    strata: [
      { name: 'I · HUMUS', bg: '#202b36', brick: '#2c3c4a', vein: '#161e26', accent: '#34d399' },
      { name: 'II · SPORE', bg: '#172936', brick: '#203a4d', vein: '#0f1c26', accent: '#2dd4bf' },
      { name: 'III · FUNGAL', bg: '#182138', brick: '#233052', vein: '#101626', accent: '#38bdf8' },
      { name: 'IV · MYCELIA', bg: '#1e1936', brick: '#2b244f', vein: '#131024', accent: '#a78bfa' }
    ]
  },

  ember: {
    id: 'ember',
    name: 'Basalt Ember Sanctum',
    subtitle: 'Pro · Obsidian ridge & warm lantern forge',
    proOnly: true,
    particleKind: 'ember',
    skies: {
      dawn: {
        bands: ['#1f1a29', '#3d2838', '#7a3f3b', '#c96f4b'],
        sunOrMoon: '#fdba74',
        starAlpha: 0.35,
        cloudLight: '#d98f6c',
        cloudShadow: '#573642',
        mtnFar: '#362433',
        mtnNear: '#261a26',
        ambientTint: 'rgba(251, 146, 60, 0.08)',
        windowGlow: '#fde047'
      },
      day: {
        bands: ['#2f3145', '#4c4559', '#7a5961', '#b37a68'],
        sunOrMoon: '#fde68a',
        starAlpha: 0.1,
        cloudLight: '#d6b09c',
        cloudShadow: '#6e5663',
        mtnFar: '#473c4d',
        mtnNear: '#312938',
        ambientTint: 'rgba(251, 146, 60, 0.06)',
        windowGlow: '#fb923c'
      },
      dusk: {
        bands: ['#17131f', '#2e1e2e', '#612b32', '#ab4e38'],
        sunOrMoon: '#fb923c',
        starAlpha: 0.6,
        cloudLight: '#bd654b',
        cloudShadow: '#452836',
        mtnFar: '#2b1b29',
        mtnNear: '#1d131f',
        ambientTint: 'rgba(234, 88, 12, 0.12)',
        windowGlow: '#fde047'
      },
      night: {
        bands: ['#110e17', '#1a1424', '#291b2e', '#3d2233'],
        sunOrMoon: '#fed7aa',
        starAlpha: 0.9,
        cloudLight: '#593647',
        cloudShadow: '#2e1d2b',
        mtnFar: '#211524',
        mtnNear: '#160f1a',
        ambientTint: 'rgba(249, 115, 22, 0.09)',
        windowGlow: '#fbbf24'
      }
    },
    treeDark: '#361f24',
    treeMid: '#63302c',
    treeLight: '#a65138',
    grassTop: '#855849',
    grassMid: '#4f3532',
    grassDeep: '#332224',
    woodDark: '#291a19',
    woodMid: '#4d2f2b',
    woodLight: '#875544',
    roofDark: '#26232e',
    roofMid: '#40394d',
    roofLight: '#655a78',
    strata: [
      { name: 'I · BASALT', bg: '#261f26', brick: '#382d38', vein: '#191419', accent: '#fb923c' },
      { name: 'II · GARNET', bg: '#2b1c24', brick: '#402834', vein: '#1c1217', accent: '#f87171' },
      { name: 'III · AMETHYST', bg: '#221c33', brick: '#32294d', vein: '#161221', accent: '#c084fc' },
      { name: 'IV · HEARTHCORE', bg: '#1f1419', brick: '#361f21', vein: '#120b0e', accent: '#facc15' }
    ]
  }
};

export function resolveTimePhase(setting: 'auto' | ResolvedTimePhase, date = new Date()): ResolvedTimePhase {
  if (setting !== 'auto') return setting;
  const h = date.getHours();
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'dusk';
  return 'night';
}
