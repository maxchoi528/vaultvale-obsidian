var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  DEFAULT_SETTINGS: () => DEFAULT_SETTINGS,
  default: () => VaultValePlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian4 = require("obsidian");

// src/license.ts
var import_obsidian = require("obsidian");
var GUMROAD_CONFIG = {
  LIFETIME_PRODUCT_ID: "enrTEq73Ee43pHPNRufsEg==",
  MONTHLY_PRODUCT_ID: "WhnHrZG4NZk-9R_a_j0Hzw==",
  LIFETIME_PERMALINK: "vaultvale-pro-lifetime",
  MONTHLY_PERMALINK: "vaultvale-pro-monthly",
  LIFETIME_CHECKOUT_URL: "https://yujun57.gumroad.com/l/vaultvale-pro-lifetime",
  MONTHLY_CHECKOUT_URL: "https://yujun57.gumroad.com/l/vaultvale-pro-monthly",
  MAX_USES: 3,
  REVERIFY_INTERVAL_MS: 72 * 60 * 60 * 1e3
};
var OWNER_KEY_SALT_HEX = "9fc84149739599a9c3879f4f7e1a50ae";
var OWNER_KEY_HASH_HEX = "104acf5ee06a977a657c65bf89e725aed576fd8411d858f33f283f6609d9139b";
var OWNER_PBKDF2_ITERATIONS = 2e5;
function createFreeLicenseState() {
  return {
    active: false,
    tier: "free",
    planLabel: "Free Core",
    licenseKey: "",
    email: "",
    productId: "",
    verifiedAt: 0
  };
}
function isProActive(state) {
  return Boolean(state && state.active && state.tier === "pro");
}
function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}
function bytesToHex(bytes) {
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}
function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
async function verifyOwnerKey(candidate) {
  try {
    const subtle = typeof crypto !== "undefined" && crypto.subtle;
    if (!subtle || !candidate) return false;
    const enc = new TextEncoder();
    const baseKey = await subtle.importKey("raw", enc.encode(candidate), "PBKDF2", false, ["deriveBits"]);
    const bits = await subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: hexToBytes(OWNER_KEY_SALT_HEX).buffer,
        iterations: OWNER_PBKDF2_ITERATIONS,
        hash: "SHA-256"
      },
      baseKey,
      256
    );
    return constantTimeEqual(bytesToHex(new Uint8Array(bits)), OWNER_KEY_HASH_HEX);
  } catch {
    return false;
  }
}
var gumroadRequestTransport = {
  async postForm(url, body) {
    const res = await (0, import_obsidian.requestUrl)({
      url,
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      throw: false
    });
    return res.json || JSON.parse(res.text || "{}");
  }
};
async function activateProLicense(rawKey, transport = gumroadRequestTransport) {
  const trimmed = String(rawKey || "").trim();
  if (!trimmed) {
    return { ok: false, error: "Enter a Gumroad license key." };
  }
  if (await verifyOwnerKey(trimmed)) {
    return {
      ok: true,
      state: {
        active: true,
        tier: "pro",
        isOwner: true,
        planLabel: "Pro Owner Edition",
        licenseKey: "OWNER-LOCAL",
        email: "",
        productId: "owner-local",
        verifiedAt: Date.now()
      }
    };
  }
  const key = trimmed.toUpperCase();
  const candidates = [
    {
      label: "Pro Lifetime",
      id: GUMROAD_CONFIG.LIFETIME_PRODUCT_ID,
      permalink: GUMROAD_CONFIG.LIFETIME_PERMALINK
    },
    {
      label: "Pro Monthly",
      id: GUMROAD_CONFIG.MONTHLY_PRODUCT_ID,
      permalink: GUMROAD_CONFIG.MONTHLY_PERMALINK
    }
  ];
  let lastError = "Invalid or expired Gumroad license key.";
  for (const item of candidates) {
    const params = new URLSearchParams();
    if (item.id && !item.id.startsWith("VAULTVALE_")) {
      params.set("product_id", item.id);
    } else {
      params.set("product_permalink", item.permalink);
    }
    params.set("license_key", key);
    params.set("increment_uses_count", "true");
    try {
      const data = await transport.postForm("https://api.gumroad.com/v2/licenses/verify", params.toString());
      const purchase = data.purchase || {};
      if (data.success && !purchase.refunded && !purchase.chargebacked) {
        if (Number(data.uses || 0) > GUMROAD_CONFIG.MAX_USES) {
          lastError = `Device limit (${GUMROAD_CONFIG.MAX_USES}/${GUMROAD_CONFIG.MAX_USES}) reached on this key.`;
          continue;
        }
        return {
          ok: true,
          state: {
            active: true,
            tier: "pro",
            planLabel: item.label,
            licenseKey: key,
            email: String(purchase.email || ""),
            productId: item.id && !item.id.startsWith("VAULTVALE_") ? item.id : item.permalink,
            verifiedAt: Date.now()
          }
        };
      }
      if (typeof data.message === "string" && data.message) {
        lastError = data.message;
      }
    } catch {
      lastError = "Unable to reach api.gumroad.com right now.";
    }
  }
  return { ok: false, error: lastError };
}
async function maybeSilentReverify(current, transport = gumroadRequestTransport) {
  if (!current.active || !current.licenseKey || current.isOwner || current.licenseKey === "OWNER-LOCAL" || current.productId === "owner-local") {
    return current;
  }
  if (Date.now() - (current.verifiedAt || 0) < GUMROAD_CONFIG.REVERIFY_INTERVAL_MS) {
    return current;
  }
  try {
    const params = new URLSearchParams();
    if (current.productId.includes("==")) {
      params.set("product_id", current.productId);
    } else {
      params.set("product_permalink", current.productId || GUMROAD_CONFIG.LIFETIME_PERMALINK);
    }
    params.set("license_key", current.licenseKey);
    params.set("increment_uses_count", "false");
    const data = await transport.postForm("https://api.gumroad.com/v2/licenses/verify", params.toString());
    const purchase = data.purchase || {};
    if (data.success && !purchase.refunded && !purchase.chargebacked) {
      return { ...current, verifiedAt: Date.now() };
    }
    if (data.success === false) {
      return createFreeLicenseState();
    }
  } catch {
  }
  return current;
}

// src/settings.ts
var import_obsidian2 = require("obsidian");

// src/palettes.ts
var BIOMES = {
  meadow: {
    id: "meadow",
    name: "Sunlit Clover Meadow",
    subtitle: "Free \xB7 Cedar homestead & mossy loam strata",
    proOnly: false,
    particleKind: "firefly",
    skies: {
      dawn: {
        bands: ["#293456", "#565980", "#b16b6c", "#e6a874"],
        sunOrMoon: "#fde68a",
        starAlpha: 0.25,
        cloudLight: "#f4cbb0",
        cloudShadow: "#a37882",
        mtnFar: "#465173",
        mtnNear: "#314459",
        ambientTint: "rgba(255, 198, 138, 0.08)",
        windowGlow: "#fbbf24"
      },
      day: {
        bands: ["#4a82b5", "#689fd0", "#94c3e3", "#c8e4ef"],
        sunOrMoon: "#fef08a",
        starAlpha: 0,
        cloudLight: "#fcfaf4",
        cloudShadow: "#c7dceb",
        mtnFar: "#597ea1",
        mtnNear: "#40657d",
        ambientTint: "rgba(255, 250, 230, 0)",
        windowGlow: "#f5c76b"
      },
      dusk: {
        bands: ["#1b253d", "#343b5e", "#7c4d66", "#d17b58"],
        sunOrMoon: "#fdba74",
        starAlpha: 0.55,
        cloudLight: "#e39a7d",
        cloudShadow: "#694e6b",
        mtnFar: "#2e3852",
        mtnNear: "#222d40",
        ambientTint: "rgba(234, 120, 62, 0.1)",
        windowGlow: "#fb923c"
      },
      night: {
        bands: ["#111827", "#172235", "#213049", "#2d3d59"],
        sunOrMoon: "#f5ead6",
        starAlpha: 0.95,
        cloudLight: "#475978",
        cloudShadow: "#2b384f",
        mtnFar: "#192438",
        mtnNear: "#131d2d",
        ambientTint: "rgba(16, 24, 42, 0.16)",
        windowGlow: "#fbbf24"
      }
    },
    treeDark: "#204535",
    treeMid: "#376c47",
    treeLight: "#689d58",
    grassTop: "#89b355",
    grassMid: "#4f8342",
    grassDeep: "#335933",
    woodDark: "#3d2417",
    woodMid: "#70452a",
    woodLight: "#b97e4a",
    roofDark: "#5b2b2b",
    roofMid: "#8a413b",
    roofLight: "#ba614f",
    strata: [
      { name: "I \xB7 LOAM", bg: "#3e2920", brick: "#54382b", vein: "#2c1c16", accent: "#86ab54" },
      { name: "II \xB7 MOSS", bg: "#283635", brick: "#354946", vein: "#1c2726", accent: "#4ade80" },
      { name: "III \xB7 GROTTO", bg: "#1e2b3e", brick: "#293a54", vein: "#151e2d", accent: "#38bdf8" },
      { name: "IV \xB7 SANCTUM", bg: "#1a1a2e", brick: "#262542", vein: "#121121", accent: "#a78bfa" }
    ]
  },
  autumn: {
    id: "autumn",
    name: "Amber Harvest Orchard",
    subtitle: "Pro \xB7 Russet maples & golden sandstone vaults",
    proOnly: true,
    particleKind: "leaf",
    skies: {
      dawn: {
        bands: ["#382c47", "#6f4b5e", "#bf6c55", "#ecab69"],
        sunOrMoon: "#fde68a",
        starAlpha: 0.2,
        cloudLight: "#f6d2b2",
        cloudShadow: "#9e6865",
        mtnFar: "#594256",
        mtnNear: "#403142",
        ambientTint: "rgba(245, 158, 66, 0.08)",
        windowGlow: "#fbbf24"
      },
      day: {
        bands: ["#4b7a9e", "#6e9ab8", "#9ec0cf", "#dfd9c4"],
        sunOrMoon: "#fef08a",
        starAlpha: 0,
        cloudLight: "#faf5eb",
        cloudShadow: "#c7cfd1",
        mtnFar: "#6e7382",
        mtnNear: "#4f515e",
        ambientTint: "rgba(245, 198, 120, 0.05)",
        windowGlow: "#f59e0b"
      },
      dusk: {
        bands: ["#231e33", "#493148", "#8f4749", "#d87d4a"],
        sunOrMoon: "#fb923c",
        starAlpha: 0.5,
        cloudLight: "#e39a6d",
        cloudShadow: "#6b434f",
        mtnFar: "#3d2a3d",
        mtnNear: "#2b1e2e",
        ambientTint: "rgba(217, 119, 6, 0.1)",
        windowGlow: "#fbbf24"
      },
      night: {
        bands: ["#171524", "#221f33", "#2e2942", "#3d334c"],
        sunOrMoon: "#f5e1bd",
        starAlpha: 0.9,
        cloudLight: "#5c4e6b",
        cloudShadow: "#382f47",
        mtnFar: "#261f33",
        mtnNear: "#1b1726",
        ambientTint: "rgba(30, 20, 40, 0.14)",
        windowGlow: "#f59e0b"
      }
    },
    treeDark: "#6b2f1f",
    treeMid: "#b55628",
    treeLight: "#e39638",
    grassTop: "#ca8a3a",
    grassMid: "#8a5b2b",
    grassDeep: "#5c3b1e",
    woodDark: "#3b2116",
    woodMid: "#6e3f27",
    woodLight: "#b57441",
    roofDark: "#3f2e3b",
    roofMid: "#634452",
    roofLight: "#8c6170",
    strata: [
      { name: "I \xB7 OCHRE", bg: "#472d1e", brick: "#613e28", vein: "#331f14", accent: "#f59e0b" },
      { name: "II \xB7 SHALE", bg: "#382f2d", brick: "#4c3f3d", vein: "#27201e", accent: "#fb923c" },
      { name: "III \xB7 PYRITE", bg: "#272936", brick: "#35384a", vein: "#1b1c26", accent: "#facc15" },
      { name: "IV \xB7 HEARTH", bg: "#1c1824", brick: "#2a2336", vein: "#120f17", accent: "#f472b6" }
    ]
  },
  blossom: {
    id: "blossom",
    name: "Dawn Petal Terrace",
    subtitle: "Pro \xB7 Blossom grove & luminous jade grotto",
    proOnly: true,
    particleKind: "petal",
    skies: {
      dawn: {
        bands: ["#3b406b", "#6d628c", "#c77f8e", "#f5c2a8"],
        sunOrMoon: "#fef3c7",
        starAlpha: 0.2,
        cloudLight: "#fce7e1",
        cloudShadow: "#be91a6",
        mtnFar: "#5b5a82",
        mtnNear: "#404569",
        ambientTint: "rgba(244, 168, 184, 0.08)",
        windowGlow: "#fde047"
      },
      day: {
        bands: ["#5d93bd", "#7fb3d5", "#aed6e8", "#e6eff0"],
        sunOrMoon: "#fef9c3",
        starAlpha: 0,
        cloudLight: "#ffffff",
        cloudShadow: "#cedee8",
        mtnFar: "#7090ad",
        mtnNear: "#516e8a",
        ambientTint: "rgba(255, 240, 245, 0.03)",
        windowGlow: "#fbbf24"
      },
      dusk: {
        bands: ["#232744", "#473e66", "#915878", "#d99384"],
        sunOrMoon: "#fed7aa",
        starAlpha: 0.5,
        cloudLight: "#e6b2b0",
        cloudShadow: "#6d547a",
        mtnFar: "#393657",
        mtnNear: "#282742",
        ambientTint: "rgba(219, 128, 152, 0.1)",
        windowGlow: "#fbbf24"
      },
      night: {
        bands: ["#151a2e", "#1f2640", "#2b3454", "#3b4166"],
        sunOrMoon: "#f7eee0",
        starAlpha: 0.92,
        cloudLight: "#5a5f82",
        cloudShadow: "#343954",
        mtnFar: "#222842",
        mtnNear: "#191f33",
        ambientTint: "rgba(25, 28, 52, 0.14)",
        windowGlow: "#fbbf24"
      }
    },
    treeDark: "#8c3d59",
    treeMid: "#cc6f8a",
    treeLight: "#f2adc0",
    grassTop: "#7eb366",
    grassMid: "#4c8049",
    grassDeep: "#325937",
    woodDark: "#3f2620",
    woodMid: "#73493b",
    woodLight: "#ba836e",
    roofDark: "#26424a",
    roofMid: "#375d66",
    roofLight: "#53848c",
    strata: [
      { name: "I \xB7 SILT", bg: "#382a27", brick: "#4d3a36", vein: "#271c1a", accent: "#f4a2b8" },
      { name: "II \xB7 JADE", bg: "#1e3536", brick: "#2a4a4b", vein: "#142425", accent: "#34d399" },
      { name: "III \xB7 QUARTZ", bg: "#23283d", brick: "#313754", vein: "#181b2b", accent: "#93c5fd" },
      { name: "IV \xB7 OPAL", bg: "#1e1930", brick: "#2b2445", vein: "#131021", accent: "#c084fc" }
    ]
  },
  winter: {
    id: "winter",
    name: "Starlit Frost Hearth",
    subtitle: "Pro \xB7 Alpine snowdrifts & glacial prism caves",
    proOnly: true,
    particleKind: "snow",
    skies: {
      dawn: {
        bands: ["#23324d", "#3e5375", "#7f809e", "#d6b6ac"],
        sunOrMoon: "#fef3c7",
        starAlpha: 0.35,
        cloudLight: "#edd9d3",
        cloudShadow: "#8894ad",
        mtnFar: "#536785",
        mtnNear: "#394b69",
        ambientTint: "rgba(219, 234, 254, 0.06)",
        windowGlow: "#fbbf24"
      },
      day: {
        bands: ["#49789e", "#6f9bbd", "#9fc2d9", "#dbeaf0"],
        sunOrMoon: "#fefce8",
        starAlpha: 0,
        cloudLight: "#ffffff",
        cloudShadow: "#bfd3e0",
        mtnFar: "#7b99b3",
        mtnNear: "#587894",
        ambientTint: "rgba(224, 242, 254, 0.04)",
        windowGlow: "#fb923c"
      },
      dusk: {
        bands: ["#162136", "#253957", "#445c7d", "#947e8e"],
        sunOrMoon: "#fde68a",
        starAlpha: 0.65,
        cloudLight: "#bfa8b8",
        cloudShadow: "#495a78",
        mtnFar: "#324461",
        mtnNear: "#23324a",
        ambientTint: "rgba(56, 189, 248, 0.07)",
        windowGlow: "#fbbf24"
      },
      night: {
        bands: ["#0f1726", "#152236", "#1d324a", "#29485e"],
        sunOrMoon: "#e0f2fe",
        starAlpha: 0.98,
        cloudLight: "#4e6c8a",
        cloudShadow: "#2b4059",
        mtnFar: "#1e3047",
        mtnNear: "#152336",
        ambientTint: "rgba(52, 211, 153, 0.06)",
        windowGlow: "#fbbf24"
      }
    },
    treeDark: "#1f3e45",
    treeMid: "#326066",
    treeLight: "#cfe6ec",
    grassTop: "#e6f1f5",
    grassMid: "#9eb8c9",
    grassDeep: "#617a8f",
    woodDark: "#33221a",
    woodMid: "#5e3f30",
    woodLight: "#9c6f53",
    roofDark: "#26354a",
    roofMid: "#3a516e",
    roofLight: "#d9ebf2",
    strata: [
      { name: "I \xB7 FROST", bg: "#263447", brick: "#344761", vein: "#1b2533", accent: "#bae6fd" },
      { name: "II \xB7 SLATE", bg: "#1e2c3d", brick: "#2a3e54", vein: "#151e2b", accent: "#38bdf8" },
      { name: "III \xB7 GLACIER", bg: "#17293b", brick: "#203952", vein: "#0f1c29", accent: "#67e8f9" },
      { name: "IV \xB7 AURORA", bg: "#141e30", brick: "#1d2d45", vein: "#0c1321", accent: "#34d399" }
    ]
  },
  mycelium: {
    id: "mycelium",
    name: "Luminous Spore Grotto",
    subtitle: "Pro \xB7 Twilight canopy & bioluminescent cavern",
    proOnly: true,
    particleKind: "spore",
    skies: {
      dawn: {
        bands: ["#182638", "#294052", "#47686e", "#789e91"],
        sunOrMoon: "#a7f3d0",
        starAlpha: 0.4,
        cloudLight: "#93bfb3",
        cloudShadow: "#425b63",
        mtnFar: "#27404a",
        mtnNear: "#1b2e38",
        ambientTint: "rgba(52, 211, 153, 0.08)",
        windowGlow: "#5eead4"
      },
      day: {
        bands: ["#234254", "#335d6b", "#4d828a", "#7eb0ad"],
        sunOrMoon: "#ccfbf1",
        starAlpha: 0.1,
        cloudLight: "#bfe0da",
        cloudShadow: "#5f878a",
        mtnFar: "#32545c",
        mtnNear: "#223d45",
        ambientTint: "rgba(45, 212, 191, 0.05)",
        windowGlow: "#fbbf24"
      },
      dusk: {
        bands: ["#121d2b", "#1c3142", "#2f525c", "#4f7a73"],
        sunOrMoon: "#99f6e4",
        starAlpha: 0.65,
        cloudLight: "#6ca199",
        cloudShadow: "#2b4752",
        mtnFar: "#1e3540",
        mtnNear: "#152630",
        ambientTint: "rgba(56, 189, 248, 0.08)",
        windowGlow: "#5eead4"
      },
      night: {
        bands: ["#0d1420", "#122030", "#193040", "#23424d"],
        sunOrMoon: "#a5f3fc",
        starAlpha: 0.95,
        cloudLight: "#365866",
        cloudShadow: "#1e3340",
        mtnFar: "#162836",
        mtnNear: "#101d29",
        ambientTint: "rgba(16, 185, 129, 0.1)",
        windowGlow: "#5eead4"
      }
    },
    treeDark: "#16383b",
    treeMid: "#235e5c",
    treeLight: "#5eead4",
    grassTop: "#34d399",
    grassMid: "#1f6e5c",
    grassDeep: "#154741",
    woodDark: "#262133",
    woodMid: "#463d5c",
    woodLight: "#756894",
    roofDark: "#1b3e4a",
    roofMid: "#28606e",
    roofLight: "#45a1a6",
    strata: [
      { name: "I \xB7 HUMUS", bg: "#202b36", brick: "#2c3c4a", vein: "#161e26", accent: "#34d399" },
      { name: "II \xB7 SPORE", bg: "#172936", brick: "#203a4d", vein: "#0f1c26", accent: "#2dd4bf" },
      { name: "III \xB7 FUNGAL", bg: "#182138", brick: "#233052", vein: "#101626", accent: "#38bdf8" },
      { name: "IV \xB7 MYCELIA", bg: "#1e1936", brick: "#2b244f", vein: "#131024", accent: "#a78bfa" }
    ]
  },
  ember: {
    id: "ember",
    name: "Basalt Ember Sanctum",
    subtitle: "Pro \xB7 Obsidian ridge & warm lantern forge",
    proOnly: true,
    particleKind: "ember",
    skies: {
      dawn: {
        bands: ["#1f1a29", "#3d2838", "#7a3f3b", "#c96f4b"],
        sunOrMoon: "#fdba74",
        starAlpha: 0.35,
        cloudLight: "#d98f6c",
        cloudShadow: "#573642",
        mtnFar: "#362433",
        mtnNear: "#261a26",
        ambientTint: "rgba(251, 146, 60, 0.08)",
        windowGlow: "#fde047"
      },
      day: {
        bands: ["#2f3145", "#4c4559", "#7a5961", "#b37a68"],
        sunOrMoon: "#fde68a",
        starAlpha: 0.1,
        cloudLight: "#d6b09c",
        cloudShadow: "#6e5663",
        mtnFar: "#473c4d",
        mtnNear: "#312938",
        ambientTint: "rgba(251, 146, 60, 0.06)",
        windowGlow: "#fb923c"
      },
      dusk: {
        bands: ["#17131f", "#2e1e2e", "#612b32", "#ab4e38"],
        sunOrMoon: "#fb923c",
        starAlpha: 0.6,
        cloudLight: "#bd654b",
        cloudShadow: "#452836",
        mtnFar: "#2b1b29",
        mtnNear: "#1d131f",
        ambientTint: "rgba(234, 88, 12, 0.12)",
        windowGlow: "#fde047"
      },
      night: {
        bands: ["#110e17", "#1a1424", "#291b2e", "#3d2233"],
        sunOrMoon: "#fed7aa",
        starAlpha: 0.9,
        cloudLight: "#593647",
        cloudShadow: "#2e1d2b",
        mtnFar: "#211524",
        mtnNear: "#160f1a",
        ambientTint: "rgba(249, 115, 22, 0.09)",
        windowGlow: "#fbbf24"
      }
    },
    treeDark: "#361f24",
    treeMid: "#63302c",
    treeLight: "#a65138",
    grassTop: "#855849",
    grassMid: "#4f3532",
    grassDeep: "#332224",
    woodDark: "#291a19",
    woodMid: "#4d2f2b",
    woodLight: "#875544",
    roofDark: "#26232e",
    roofMid: "#40394d",
    roofLight: "#655a78",
    strata: [
      { name: "I \xB7 BASALT", bg: "#261f26", brick: "#382d38", vein: "#191419", accent: "#fb923c" },
      { name: "II \xB7 GARNET", bg: "#2b1c24", brick: "#402834", vein: "#1c1217", accent: "#f87171" },
      { name: "III \xB7 AMETHYST", bg: "#221c33", brick: "#32294d", vein: "#161221", accent: "#c084fc" },
      { name: "IV \xB7 HEARTHCORE", bg: "#1f1419", brick: "#361f21", vein: "#120b0e", accent: "#facc15" }
    ]
  }
};
function resolveTimePhase(setting, date = /* @__PURE__ */ new Date()) {
  if (setting !== "auto") return setting;
  const h = date.getHours();
  if (h >= 5 && h < 8) return "dawn";
  if (h >= 8 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}

// src/settings.ts
var VaultValeSettingTab = class extends import_obsidian2.PluginSettingTab {
  constructor(app, plugin, host) {
    super(app, plugin);
    this.host = host;
  }
  refreshSettingsUI() {
    if ((0, import_obsidian2.requireApiVersion)("1.13.0")) {
      this.update();
    } else {
      this.renderLegacy();
    }
  }
  // Declarative Settings API (Obsidian 1.13.0+) for native rendering & settings search indexing.
  getSettingDefinitions() {
    const settings = this.host.settings;
    const pro = isProActive(settings.license);
    const biomeOptions = {};
    Object.keys(BIOMES).forEach((id) => {
      const b = BIOMES[id];
      biomeOptions[id] = b.proOnly && !pro ? `${b.name} (Pro)` : b.name;
    });
    const items = [
      {
        type: "group",
        heading: "Homestead & Knowledge Cavern",
        items: [
          {
            name: "Pro License",
            desc: "Everything runs 100% locally on your vault. Outbound network calls only happen when activating or verifying an optional Gumroad Pro license key.",
            aliases: ["license", "pro", "gumroad", "activate", "key"],
            render: (setting) => {
              const curPro = isProActive(this.host.settings.license);
              setting.setName(
                curPro ? `Pro Active \xB7 ${this.host.settings.license.planLabel}` : "Gumroad Pro License Key"
              );
              let enteredKey = "";
              setting.addText((text) => {
                text.setPlaceholder("XXXX-XXXX-XXXX-XXXX");
                text.onChange((v) => {
                  enteredKey = v;
                });
              });
              setting.addButton((btn) => {
                btn.setButtonText(curPro ? "Re-verify" : "Activate Pro").setCta().onClick(async () => {
                  const res = await activateProLicense(enteredKey, this.host.getGumroadTransport());
                  if (res.ok && res.state) {
                    await this.host.saveAndRefresh({ license: res.state });
                    new import_obsidian2.Notice(`VaultVale Pro activated (${res.state.planLabel}).`);
                    this.refreshSettingsUI();
                  } else {
                    new import_obsidian2.Notice(res.error || "License verification failed.");
                  }
                });
              });
              if (curPro) {
                setting.addButton((btn) => {
                  btn.setButtonText("Deactivate").onClick(async () => {
                    await this.host.saveAndRefresh({
                      license: createFreeLicenseState(),
                      biome: "meadow"
                    });
                    new import_obsidian2.Notice("License cleared on this device.");
                    this.refreshSettingsUI();
                  });
                });
              }
            }
          },
          {
            name: "Upgrade Links",
            desc: "Unlock all 6 biomes, deep strata mapping, offline hearth & rain audio, custom decor, and 4K watermark-free postcards across 3 devices.",
            visible: () => !isProActive(this.host.settings.license),
            aliases: ["buy", "lifetime", "monthly", "pricing"],
            render: (setting) => {
              const row = setting.controlEl.createDiv({ cls: "vv-checkout-links" });
              const lifeLink = row.createEl("a", {
                cls: "vv-checkout-btn is-primary",
                text: "Get Pro Lifetime (one-time)",
                href: GUMROAD_CONFIG.LIFETIME_CHECKOUT_URL
              });
              lifeLink.target = "_blank";
              lifeLink.rel = "noopener noreferrer";
              const moLink = row.createEl("a", {
                cls: "vv-checkout-btn",
                text: "Get Pro Monthly",
                href: GUMROAD_CONFIG.MONTHLY_CHECKOUT_URL
              });
              moLink.target = "_blank";
              moLink.rel = "noopener noreferrer";
            }
          },
          {
            name: "Homestead Biome",
            desc: "Choose your surface homestead & subterranean cavern palette.",
            aliases: ["theme", "season", "palette", "biome"],
            control: { type: "dropdown", key: "biome", options: biomeOptions }
          },
          {
            name: "Pixel Companion",
            desc: "Wandering creature beside your campfire and crops.",
            aliases: ["pet", "fox", "owl", "wisp", "cat"],
            control: {
              type: "dropdown",
              key: "companion",
              options: {
                fox: "Ember Fox",
                owl: "Barn Owl",
                wisp: "Moss Wisp",
                cat: "Slate Cat"
              }
            }
          },
          {
            name: "Sky Time-of-Day",
            desc: "Auto follows your local system clock, or pin a specific lighting mood.",
            aliases: ["dawn", "day", "dusk", "night", "sky"],
            control: {
              type: "dropdown",
              key: "timeOfDay",
              options: {
                auto: "Auto (System Clock)",
                dawn: "Dawn",
                day: "Daylight",
                dusk: "Dusk",
                night: "Starlit Night"
              }
            }
          },
          {
            name: "Daily Word Goal",
            desc: "Controls crop growth rate across your 4 daily homestead garden beds.",
            aliases: ["words", "goal", "crop", "streak"],
            control: { type: "slider", key: "dailyWordGoal", min: 100, max: 2e3, step: 50 }
          },
          {
            name: "Hearth & Rain Audio Volume (Pro)",
            desc: "Adjust offline WebAudio ambient synthesizer volume.",
            aliases: ["audio", "sound", "volume", "rain", "hearth"],
            control: { type: "slider", key: "soundVolumePct", min: 0, max: 100, step: 5 }
          },
          {
            name: "Homestead Porch Lanterns & Benches (Pro)",
            desc: "Customize extra courtyard decorations placed beside your cabin.",
            aliases: ["decor", "lantern", "bench"],
            control: { type: "toggle", key: "lanternDecor" }
          }
        ]
      }
    ];
    const folders = this.host.lastSnapshot.folderNames.slice(0, 12);
    if (folders.length > 0) {
      const folderItems = folders.map((folder) => ({
        name: folder,
        desc: "Pin which geological cavern depth hosts this folder landmark.",
        control: {
          type: "dropdown",
          key: `folder:${folder}`,
          options: {
            "0": "Stratum I (Loam)",
            "1": "Stratum II (Moss)",
            "2": "Stratum III (Grotto \xB7 Pro)",
            "3": "Stratum IV (Sanctum \xB7 Pro)"
          }
        }
      }));
      items.push({
        type: "group",
        heading: "Subterranean Folder Stratum Mapping (Pro)",
        items: folderItems
      });
    }
    return items;
  }
  getControlValue(key) {
    const s = this.host.settings;
    if (key === "biome") return s.biome;
    if (key === "companion") return s.companion;
    if (key === "timeOfDay") return s.timeOfDay;
    if (key === "dailyWordGoal") return s.dailyWordGoal;
    if (key === "soundVolumePct") return Math.round(s.soundVolume * 100);
    if (key === "lanternDecor") return s.placedDecor.some((d) => d.kind === "lantern");
    if (key.startsWith("folder:")) {
      const folder = key.slice("folder:".length);
      const cur = s.customFolderStratums[folder];
      return cur !== void 0 ? String(cur) : "0";
    }
    return void 0;
  }
  async setControlValue(key, value) {
    const s = this.host.settings;
    const pro = isProActive(s.license);
    if (key === "biome") {
      const chosen = String(value);
      if (BIOMES[chosen]?.proOnly && !pro) {
        new import_obsidian2.Notice(`${BIOMES[chosen].name} requires VaultVale Pro.`);
        this.refreshSettingsUI();
        return;
      }
      await this.host.saveAndRefresh({ biome: chosen });
      return;
    }
    if (key === "companion") {
      await this.host.saveAndRefresh({ companion: String(value) });
      return;
    }
    if (key === "timeOfDay") {
      await this.host.saveAndRefresh({ timeOfDay: String(value) });
      return;
    }
    if (key === "dailyWordGoal") {
      await this.host.saveAndRefresh({ dailyWordGoal: Number(value) });
      return;
    }
    if (key === "soundVolumePct") {
      await this.host.saveAndRefresh({ soundVolume: Number(value) / 100 });
      return;
    }
    if (key === "lanternDecor") {
      const on = Boolean(value);
      if (!pro) {
        new import_obsidian2.Notice("Custom homestead decor placement unlocks with VaultVale Pro.");
        this.refreshSettingsUI();
        return;
      }
      const others = s.placedDecor.filter((d) => d.kind !== "lantern");
      if (on) others.push({ id: "decor-lantern", kind: "lantern", xNorm: 0.14 });
      await this.host.saveAndRefresh({ placedDecor: others });
      return;
    }
    if (key.startsWith("folder:")) {
      const folder = key.slice("folder:".length);
      if (!pro) {
        new import_obsidian2.Notice("Custom folder stratum mapping unlocks with VaultVale Pro.");
        this.refreshSettingsUI();
        return;
      }
      const nextMap = { ...s.customFolderStratums, [folder]: Number(value) };
      await this.host.saveAndRefresh({ customFolderStratums: nextMap });
    }
  }
  // Fallback imperative renderer for Obsidian versions prior to 1.13.0 (minAppVersion: 1.7.2).
  display() {
    this.renderLegacy();
  }
  renderLegacy() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("vv-settings");
    const settings = this.host.settings;
    const pro = isProActive(settings.license);
    new import_obsidian2.Setting(containerEl).setName("Homestead & Knowledge Cavern").setHeading();
    containerEl.createEl("p", {
      cls: "vv-settings-intro",
      text: "Everything runs 100% locally on your vault. Outbound network calls only happen when activating or verifying an optional Gumroad Pro license key."
    });
    const licBox = containerEl.createDiv({ cls: "vv-license-panel" });
    licBox.createDiv({
      cls: "vv-license-status",
      text: pro ? `Pro Active \xB7 ${settings.license.planLabel}${settings.license.email ? ` (${settings.license.email})` : ""}` : "Free Core Active \xB7 Spring Meadow + Top 2 Strata + Postcard Export"
    });
    let enteredKey = "";
    new import_obsidian2.Setting(licBox).setName("Gumroad Pro License Key").setDesc(
      pro ? "All 6 biomes, unlimited deep strata mapping, offline WebAudio soundscape, custom decor, and 4K watermark-free postcards are unlocked." : "Unlocks all 6 biomes, custom folder-to-stratum mapping, offline campfire & rain WebAudio synth, homestead decor, and 4K watermark-free postcards across 3 devices."
    ).addText((text) => {
      text.setPlaceholder("XXXX-XXXX-XXXX-XXXX");
      text.onChange((v) => {
        enteredKey = v;
      });
    }).addButton((btn) => {
      btn.setButtonText(pro ? "Re-verify" : "Activate Pro").setCta().onClick(async () => {
        const res = await activateProLicense(enteredKey, this.host.getGumroadTransport());
        if (res.ok && res.state) {
          await this.host.saveAndRefresh({ license: res.state });
          new import_obsidian2.Notice(`VaultVale Pro activated (${res.state.planLabel}).`);
          this.renderLegacy();
        } else {
          new import_obsidian2.Notice(res.error || "License verification failed.");
        }
      });
    });
    if (pro) {
      new import_obsidian2.Setting(licBox).setName("Deactivate Device License").setDesc("Revert this device back to Free Core mode.").addButton((btn) => {
        btn.setButtonText("Deactivate").onClick(async () => {
          await this.host.saveAndRefresh({
            license: createFreeLicenseState(),
            biome: "meadow"
          });
          new import_obsidian2.Notice("License cleared on this device.");
          this.renderLegacy();
        });
      });
    } else {
      const linkRow = licBox.createDiv({ cls: "vv-checkout-links" });
      const lifeLink = linkRow.createEl("a", {
        cls: "vv-checkout-btn is-primary",
        text: "Get Pro Lifetime (one-time)",
        href: GUMROAD_CONFIG.LIFETIME_CHECKOUT_URL
      });
      lifeLink.target = "_blank";
      lifeLink.rel = "noopener noreferrer";
      const moLink = linkRow.createEl("a", {
        cls: "vv-checkout-btn",
        text: "Get Pro Monthly",
        href: GUMROAD_CONFIG.MONTHLY_CHECKOUT_URL
      });
      moLink.target = "_blank";
      moLink.rel = "noopener noreferrer";
    }
    new import_obsidian2.Setting(containerEl).setName("Homestead Biome").setDesc("Choose your surface homestead & subterranean cavern palette.").addDropdown((drop) => {
      Object.keys(BIOMES).forEach((id) => {
        const b = BIOMES[id];
        drop.addOption(id, b.proOnly && !pro ? `${b.name} (Pro)` : b.name);
      });
      drop.setValue(settings.biome);
      drop.onChange(async (val) => {
        const chosen = val;
        if (BIOMES[chosen].proOnly && !pro) {
          drop.setValue(settings.biome);
          new import_obsidian2.Notice(`${BIOMES[chosen].name} requires VaultVale Pro.`);
          return;
        }
        await this.host.saveAndRefresh({ biome: chosen });
      });
    });
    new import_obsidian2.Setting(containerEl).setName("Pixel Companion").setDesc("Wandering creature beside your campfire and crops.").addDropdown((drop) => {
      drop.addOption("fox", "Ember Fox");
      drop.addOption("owl", "Barn Owl");
      drop.addOption("wisp", "Moss Wisp");
      drop.addOption("cat", "Slate Cat");
      drop.setValue(settings.companion);
      drop.onChange(async (val) => {
        await this.host.saveAndRefresh({ companion: val });
      });
    });
    new import_obsidian2.Setting(containerEl).setName("Sky Time-of-Day").setDesc("Auto follows your local system clock, or pin a specific lighting mood.").addDropdown((drop) => {
      drop.addOption("auto", "Auto (System Clock)");
      drop.addOption("dawn", "Dawn");
      drop.addOption("day", "Daylight");
      drop.addOption("dusk", "Dusk");
      drop.addOption("night", "Starlit Night");
      drop.setValue(settings.timeOfDay);
      drop.onChange(async (val) => {
        await this.host.saveAndRefresh({ timeOfDay: val });
      });
    });
    new import_obsidian2.Setting(containerEl).setName("Daily Word Goal").setDesc("Controls crop growth rate across your 4 daily homestead garden beds.").addSlider((sl) => {
      sl.setLimits(100, 2e3, 50).setValue(settings.dailyWordGoal).onChange(async (val) => {
        await this.host.saveAndRefresh({ dailyWordGoal: val });
      });
    });
    new import_obsidian2.Setting(containerEl).setName("Hearth & Rain Audio Volume (Pro)").setDesc("Adjust offline WebAudio ambient synthesizer volume.").addSlider((sl) => {
      sl.setLimits(0, 100, 5).setValue(Math.round(settings.soundVolume * 100)).onChange(async (val) => {
        await this.host.saveAndRefresh({ soundVolume: val / 100 });
      });
    });
    new import_obsidian2.Setting(containerEl).setName("Homestead Porch Lanterns & Benches (Pro)").setDesc("Customize extra courtyard decorations placed beside your cabin.").addToggle((tog) => {
      tog.setValue(settings.placedDecor.some((d) => d.kind === "lantern"));
      tog.onChange(async (on) => {
        if (!pro) {
          tog.setValue(false);
          new import_obsidian2.Notice("Custom homestead decor placement unlocks with VaultVale Pro.");
          return;
        }
        const others = settings.placedDecor.filter((d) => d.kind !== "lantern");
        if (on) others.push({ id: "decor-lantern", kind: "lantern", xNorm: 0.14 });
        await this.host.saveAndRefresh({ placedDecor: others });
      });
    });
    const folders = this.host.lastSnapshot.folderNames.slice(0, 12);
    if (folders.length > 0) {
      new import_obsidian2.Setting(containerEl).setName("Subterranean Folder Stratum Mapping (Pro)").setHeading();
      for (const folder of folders) {
        new import_obsidian2.Setting(containerEl).setName(folder).setDesc("Pin which geological cavern depth hosts this folder landmark.").addDropdown((drop) => {
          drop.addOption("0", "Stratum I (Loam)");
          drop.addOption("1", "Stratum II (Moss)");
          drop.addOption("2", "Stratum III (Grotto \xB7 Pro)");
          drop.addOption("3", "Stratum IV (Sanctum \xB7 Pro)");
          const cur = settings.customFolderStratums[folder];
          drop.setValue(cur !== void 0 ? String(cur) : "0");
          drop.onChange(async (val) => {
            if (!pro) {
              new import_obsidian2.Notice("Custom folder stratum mapping unlocks with VaultVale Pro.");
              drop.setValue("0");
              return;
            }
            const nextMap = { ...settings.customFolderStratums, [folder]: Number(val) };
            await this.host.saveAndRefresh({ customFolderStratums: nextMap });
          });
        });
      }
    }
  }
};

// src/vault-scanner.ts
var CROP_CYCLE = ["sunroot", "dewberry", "moonfern", "hearthwheat"];
var TONE_CYCLE = ["cyan", "emerald", "amethyst", "amber"];
function countWordsQuick(content) {
  const trimmed = content.trim();
  if (!trimmed) return 0;
  const latin = trimmed.match(/[A-Za-z0-9_'-]+/g)?.length || 0;
  const cjk = trimmed.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g)?.length || 0;
  return latin + cjk;
}
function countTaskCheckboxes(content) {
  const completedMatches = content.match(/^\s*[-*]\s+\[[xX]\]/gm);
  const openMatches = content.match(/^\s*[-*]\s+\[\s\]/gm);
  return {
    completed: completedMatches ? completedMatches.length : 0,
    open: openMatches ? openMatches.length : 0
  };
}
function computeStreakDays(mtimes, nowMs = Date.now()) {
  if (!mtimes.length) return 0;
  const dayKeys = /* @__PURE__ */ new Set();
  for (const ms of mtimes) {
    const d = new Date(ms);
    dayKeys.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  }
  const cursor = new Date(nowMs);
  cursor.setHours(0, 0, 0, 0);
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  if (!dayKeys.has(keyOf(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!dayKeys.has(keyOf(cursor))) return 0;
  }
  let streak = 0;
  while (dayKeys.has(keyOf(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
function buildSnapshotFromRecords(vaultName, records, settings, nowMs = Date.now()) {
  const isPro = settings.license.active && settings.license.tier === "pro";
  const todayStart = new Date(nowMs);
  todayStart.setHours(0, 0, 0, 0);
  const todayCutoff = todayStart.getTime();
  let totalWords = 0;
  let todayWords = 0;
  let completedTasks = 0;
  let openTasks = 0;
  const mtimes = [];
  const folderMap = /* @__PURE__ */ new Map();
  for (const rec of records) {
    totalWords += rec.wordCount;
    completedTasks += rec.completedTasks;
    openTasks += rec.openTasks;
    mtimes.push(rec.mtime);
    if (rec.mtime >= todayCutoff) {
      todayWords += rec.wordCount;
    }
    const topFolder = rec.folder === "/" || !rec.folder ? "Root Hearth" : rec.folder.split("/")[0];
    const bucket = folderMap.get(topFolder) || [];
    bucket.push(rec);
    folderMap.set(topFolder, bucket);
  }
  const totalNotes = records.length;
  const streakDays = computeStreakDays(mtimes, nowMs);
  const cottageTier = totalNotes >= 100 ? 3 : totalNotes >= 25 ? 2 : 1;
  const goal = Math.max(100, settings.dailyWordGoal || 400);
  const recentSorted = [...records].sort((a, b) => b.mtime - a.mtime);
  const stageFromRatio = (ratio) => {
    if (ratio >= 1) return 3;
    if (ratio >= 0.55) return 2;
    if (ratio >= 0.2) return 1;
    return 0;
  };
  let todayCompletedTasks = 0;
  let todayOpenTasks = 0;
  for (const rec of records) {
    if (rec.mtime >= todayCutoff) {
      todayCompletedTasks += rec.completedTasks;
      todayOpenTasks += rec.openTasks;
    }
  }
  const hasTodayTasks = todayCompletedTasks + todayOpenTasks > 0;
  const taskDone = hasTodayTasks ? todayCompletedTasks : completedTasks;
  const taskTotal = hasTodayTasks ? todayCompletedTasks + todayOpenTasks : completedTasks + openTasks;
  const cropMetrics = [
    { label: "Daily Words", ratio: todayWords / goal, notePath: recentSorted[0]?.path },
    { label: hasTodayTasks ? "Today Tasks" : "Completed Tasks", ratio: taskDone / Math.max(4, taskTotal || 4), notePath: recentSorted[1]?.path || recentSorted[0]?.path },
    { label: "Writing Streak", ratio: streakDays / 7, notePath: recentSorted[2]?.path || recentSorted[0]?.path },
    { label: "Vault Harvest", ratio: totalWords / 4e3, notePath: recentSorted[3]?.path || recentSorted[0]?.path }
  ];
  const crops = cropMetrics.map((m, idx) => {
    const clamped = Math.max(0, Math.min(1, m.ratio));
    return {
      id: `crop-${idx}`,
      crop: CROP_CYCLE[idx],
      stage: stageFromRatio(clamped),
      label: m.label,
      notePath: m.notePath,
      progressPct: Math.round(clamped * 100)
    };
  });
  const foldersSorted = Array.from(folderMap.entries()).sort((a, b) => b[1].length - a[1].length);
  const hubsSorted = [...records].sort((a, b) => b.backlinks - a.backlinks || b.wordCount - a.wordCount);
  const landmarks = [];
  const usedPaths = /* @__PURE__ */ new Set();
  foldersSorted.slice(0, 6).forEach(([folderName, items], idx) => {
    const customLayer = settings.customFolderStratums[folderName];
    const defaultLayer = idx % 4;
    const depthLayer = isPro && customLayer !== void 0 ? customLayer : defaultLayer;
    const topNote = [...items].sort((a, b) => b.backlinks - a.backlinks || b.mtime - a.mtime)[0];
    if (topNote) usedPaths.add(topNote.path);
    const kind = idx % 3 === 2 ? "chest" : "signpost";
    landmarks.push({
      id: `folder-${idx}`,
      kind,
      label: folderName,
      subtitle: `${items.length} note${items.length === 1 ? "" : "s"} \xB7 opens ${topNote?.basename || folderName}`,
      notePath: topNote?.path || "",
      folderPath: folderName,
      noteCount: items.length,
      backlinkCount: topNote?.backlinks || 0,
      depthLayer,
      xNorm: 0.16 + idx * 0.23 % 0.68,
      accent: TONE_CYCLE[idx % TONE_CYCLE.length],
      lockedByFreeTier: !isPro && depthLayer >= 2
    });
  });
  let hubAdded = 0;
  for (const hub of hubsSorted) {
    if (hubAdded >= 6) break;
    if (usedPaths.has(hub.path) && hubsSorted.length > 6) continue;
    const depthLayer = (hubAdded + 1) % 4;
    const kind = hubAdded % 2 === 0 ? "crystal" : "tome";
    landmarks.push({
      id: `hub-${hubAdded}`,
      kind,
      label: hub.basename,
      subtitle: `${hub.backlinks} backlinks \xB7 ${hub.wordCount} words`,
      notePath: hub.path,
      folderPath: hub.folder || "/",
      noteCount: 1,
      backlinkCount: hub.backlinks,
      depthLayer,
      xNorm: 0.22 + hubAdded * 0.27 % 0.66,
      accent: TONE_CYCLE[(hubAdded + 1) % TONE_CYCLE.length],
      lockedByFreeTier: !isPro && depthLayer >= 2
    });
    hubAdded++;
  }
  for (let layer = 0; layer < 4; layer++) {
    const group = landmarks.filter((l) => l.depthLayer === layer);
    const n = group.length;
    group.forEach((item, i) => {
      item.xNorm = (i + 1) / (n + 1);
      item.xNorm = Math.max(0.14, Math.min(0.86, item.xNorm));
    });
  }
  return {
    vaultName: vaultName || "My Vault",
    totalNotes,
    totalWords,
    todayWords,
    completedTasks,
    openTasks,
    streakDays,
    cottageTier,
    deepestLayerUnlocked: isPro ? 4 : 2,
    crops,
    landmarks,
    folderNames: foldersSorted.map(([name]) => name),
    scannedAt: nowMs
  };
}
async function scanObsidianVault(app, settings) {
  const files = app.vault.getMarkdownFiles();
  const backlinkCounts = /* @__PURE__ */ new Map();
  const resolvedLinks = app.metadataCache.resolvedLinks || {};
  for (const sourcePath of Object.keys(resolvedLinks)) {
    const targets = resolvedLinks[sourcePath];
    if (!targets) continue;
    for (const targetPath of Object.keys(targets)) {
      backlinkCounts.set(targetPath, (backlinkCounts.get(targetPath) || 0) + (targets[targetPath] || 1));
    }
  }
  const sortedByMtime = [...files].sort((a, b) => (b.stat?.mtime || 0) - (a.stat?.mtime || 0));
  const sampled = sortedByMtime.slice(0, 600);
  const records = [];
  for (let i = 0; i < sortedByMtime.length; i++) {
    const file = sortedByMtime[i];
    let wordCount = Math.max(40, Math.round((file.stat?.size || 200) / 6));
    let completedTasks = 0;
    let openTasks = 0;
    if (i < sampled.length) {
      try {
        const text = await app.vault.cachedRead(file);
        wordCount = countWordsQuick(text);
        const tasks = countTaskCheckboxes(text);
        completedTasks = tasks.completed;
        openTasks = tasks.open;
      } catch {
      }
    }
    records.push({
      path: file.path,
      basename: file.basename,
      folder: file.parent?.path || "/",
      mtime: file.stat?.mtime || 0,
      wordCount,
      completedTasks,
      openTasks,
      backlinks: backlinkCounts.get(file.path) || 0
    });
  }
  const vaultName = typeof app.vault.getName === "function" ? app.vault.getName() : "Vault";
  return buildSnapshotFromRecords(vaultName, records, settings);
}

// src/view.ts
var import_obsidian3 = require("obsidian");

// src/audio-synth.ts
var CozyAudioSynth = class {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.crackleTimer = null;
    this.active = false;
    this.volume = 0.35;
    this.rainMix = 0.45;
  }
  isActive() {
    return this.active;
  }
  setVolume(vol, rainMix = this.rainMix) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.rainMix = Math.max(0, Math.min(1, rainMix));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.4, this.ctx.currentTime, 0.08);
    }
  }
  start(volume = 0.35, rainMix = 0.45) {
    if (this.active) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      this.ctx = new AudioCtx();
      this.volume = volume;
      this.rainMix = rainMix;
      const master = this.ctx.createGain();
      master.gain.value = this.volume * 0.4;
      master.connect(this.ctx.destination);
      this.masterGain = master;
      const sr = this.ctx.sampleRate;
      const len = sr * 3;
      const buffer = this.ctx.createBuffer(1, len, sr);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }
      const fireSrc = this.ctx.createBufferSource();
      fireSrc.buffer = buffer;
      fireSrc.loop = true;
      const fireFilter = this.ctx.createBiquadFilter();
      fireFilter.type = "lowpass";
      fireFilter.frequency.value = 190;
      const fireGain = this.ctx.createGain();
      fireGain.gain.value = 0.75;
      fireSrc.connect(fireFilter);
      fireFilter.connect(fireGain);
      fireGain.connect(master);
      fireSrc.start();
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = buffer;
      rainSrc.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = "bandpass";
      rainFilter.frequency.value = 950;
      rainFilter.Q.value = 0.65;
      const rainGain = this.ctx.createGain();
      rainGain.gain.value = this.rainMix * 0.55;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(master);
      rainSrc.start();
      this.crackleTimer = window.setInterval(() => {
        if (!this.ctx || !this.masterGain || Math.random() > 0.42) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(1100 + Math.random() * 1400, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.025);
        env.gain.setValueAtTime(0.06, now);
        env.gain.exponentialRampToValueAtTime(1e-4, now + 0.03);
        osc.connect(env);
        env.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.035);
      }, 280);
      this.active = true;
      return true;
    } catch {
      this.stop();
      return false;
    }
  }
  playCompletionChime() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = this.ctx || new AudioCtx();
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const now = ctx.currentTime + idx * 0.11;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.46);
      });
    } catch {
    }
  }
  stop() {
    if (this.crackleTimer !== null) {
      window.clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {
      });
      this.ctx = null;
    }
    this.masterGain = null;
    this.active = false;
  }
};

// src/focus-timer.ts
var CampfireFocusController = class {
  constructor(initialCompleted, initialSparks, onChange, onComplete) {
    this.timerId = null;
    this.state = {
      running: false,
      durationMinutes: 25,
      remainingSeconds: 25 * 60,
      completedSessions: initialCompleted,
      focusSparks: initialSparks
    };
    this.onChange = onChange;
    this.onComplete = onComplete;
  }
  getState() {
    return { ...this.state };
  }
  setDuration(minutes) {
    if (this.state.running) return;
    this.state.durationMinutes = minutes;
    this.state.remainingSeconds = minutes * 60;
    this.onChange(this.getState());
  }
  toggle() {
    if (this.state.running) {
      this.pause();
    } else {
      this.start();
    }
  }
  start() {
    if (this.state.running) return;
    if (this.state.remainingSeconds <= 0) {
      this.state.remainingSeconds = this.state.durationMinutes * 60;
    }
    this.state.running = true;
    this.onChange(this.getState());
    this.timerId = window.setInterval(() => {
      if (this.state.remainingSeconds > 1) {
        this.state.remainingSeconds -= 1;
        this.onChange(this.getState());
      } else {
        this.completeSession();
      }
    }, 1e3);
  }
  pause() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.state.running = false;
    this.onChange(this.getState());
  }
  reset() {
    this.pause();
    this.state.remainingSeconds = this.state.durationMinutes * 60;
    this.onChange(this.getState());
  }
  completeSession() {
    this.pause();
    this.state.remainingSeconds = this.state.durationMinutes * 60;
    this.state.completedSessions += 1;
    this.state.focusSparks += Math.max(10, this.state.durationMinutes);
    const snapshot = this.getState();
    this.onChange(snapshot);
    this.onComplete(snapshot);
  }
  destroy() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }
};
function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

// src/pixel-sprites.ts
var FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["10001", "10001", "10001", "11111", "00001", "00001", "00001"],
  "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  "6": ["01111", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  ":": ["00", "00", "11", "00", "11", "00", "00"],
  ".": ["00", "00", "00", "00", "00", "11", "11"],
  ",": ["00", "00", "00", "00", "00", "01", "10"],
  "-": ["0000", "0000", "0000", "1111", "0000", "0000", "0000"],
  "/": ["0001", "0001", "0010", "0010", "0100", "1000", "1000"],
  "+": ["000", "000", "010", "111", "010", "000", "000"],
  "\xB7": ["00", "00", "00", "11", "00", "00", "00"],
  "%": ["11001", "11010", "00100", "00100", "01011", "10011", "00000"],
  " ": ["000", "000", "000", "000", "000", "000", "000"]
};
function measurePixelText(text, scale = 1, tracking = 1) {
  let w = 0;
  const upper = text.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    const g = FONT_5X7[upper[i]] || FONT_5X7[" "];
    w += (g[0].length + (i < upper.length - 1 ? tracking : 0)) * scale;
  }
  return w;
}
function drawPixelText(ctx, text, x, y, color, shadow, scale = 1, tracking = 1) {
  let cx = Math.round(x);
  const cy = Math.round(y);
  const upper = text.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    const glyph = FONT_5X7[upper[i]] || FONT_5X7[" "];
    const gw = glyph[0].length;
    for (let gy = 0; gy < glyph.length; gy++) {
      const row = glyph[gy];
      for (let gx = 0; gx < gw; gx++) {
        if (row[gx] === "1") {
          if (shadow) {
            ctx.fillStyle = shadow;
            ctx.fillRect(cx + gx * scale + scale, cy + gy * scale + scale, scale, scale);
          }
          ctx.fillStyle = color;
          ctx.fillRect(cx + gx * scale, cy + gy * scale, scale, scale);
        }
      }
    }
    cx += (gw + tracking) * scale;
  }
  return cx;
}
function pxRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function drawMatrix(ctx, x, y, rows, legend, flipX = false) {
  const h = rows.length;
  const w = rows[0]?.length || 0;
  for (let ry = 0; ry < h; ry++) {
    const row = rows[ry];
    for (let rx = 0; rx < w; rx++) {
      const ch = row[rx];
      const col = legend[ch];
      if (!col) continue;
      const dx = flipX ? w - 1 - rx : rx;
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x + dx), Math.round(y + ry), 1, 1);
    }
  }
}
function drawPineSprite(ctx, cx, baseY, height, biome) {
  pxRect(ctx, cx - 1, baseY - 4, 2, 4, biome.woodDark);
  if (biome.id === "blossom" || biome.id === "autumn") {
    const crownY = baseY - Math.max(10, Math.round(height * 0.62));
    const r = Math.max(5, Math.round(height * 0.36));
    for (let dy = -r; dy <= r - 2; dy++) {
      const span = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
      pxRect(ctx, cx - span, crownY + dy, span * 2 + 1, 1, biome.treeDark);
      pxRect(ctx, cx - span, crownY + dy, Math.max(2, Math.round(span * 1.4)), 1, biome.treeMid);
      if (dy < 0 && span >= 2) {
        pxRect(ctx, cx - span + 1, crownY + dy, Math.max(1, Math.round(span * 0.85)), 1, biome.treeLight);
      }
    }
    if (biome.id === "blossom") {
      pxRect(ctx, cx - 2, baseY - 1, 1, 1, "#fbcfe8");
      pxRect(ctx, cx + 3, baseY - 1, 2, 1, "#f9a8d4");
    } else {
      pxRect(ctx, cx - 3, baseY - 1, 2, 1, "#e39638");
      pxRect(ctx, cx + 2, baseY - 1, 2, 1, "#b55628");
    }
    return;
  }
  const tiers = Math.max(3, Math.floor(height / 5));
  for (let t = 0; t < tiers; t++) {
    const ty = baseY - 3 - t * 4;
    const halfW = Math.max(2, (tiers - t) * 2 + 1);
    for (let dy = 0; dy < 5; dy++) {
      const rw = Math.max(1, halfW - dy);
      const y = ty - dy;
      pxRect(ctx, cx - rw, y, rw * 2 + 1, 1, biome.treeDark);
      pxRect(ctx, cx - rw, y, Math.max(1, rw), 1, biome.treeMid);
      if (rw >= 2 && dy <= 2) {
        pxRect(ctx, cx - rw + 1, y, Math.max(1, Math.floor(rw / 2)), 1, biome.treeLight);
      }
      if (biome.id === "winter" && dy === 3) {
        pxRect(ctx, cx - rw, y, rw * 2 + 1, 1, "#e8f4fa");
      }
    }
  }
  if (biome.id === "winter") {
    pxRect(ctx, cx - 1, baseY - 3 - tiers * 4, 2, 2, "#f8fafc");
  }
}
function drawHomesteadCottage(ctx, x, groundY, tier, biome, windowGlow, tick) {
  const w = tier === 1 ? 34 : tier === 2 ? 44 : 54;
  const h = tier === 1 ? 16 : tier === 2 ? 19 : 22;
  const left = Math.round(x - w / 2);
  const wallTop = groundY - h;
  const chimX = left + w - 10;
  const chimTop = wallTop - 16;
  pxRect(ctx, chimX, chimTop, 5, 16, "#4b5563");
  pxRect(ctx, chimX, chimTop, 2, 16, "#64748b");
  pxRect(ctx, chimX - 1, chimTop - 1, 7, 2, "#94a3b8");
  for (let i = 0; i < 3; i++) {
    const phase = (tick * 0.04 + i * 0.33) % 1;
    const sx = chimX + 1 + Math.round(Math.sin(phase * 5 + i) * 2 + phase * 6);
    const sy = chimTop - 3 - Math.round(phase * 12);
    ctx.fillStyle = phase > 0.65 ? "rgba(203, 213, 225, 0.35)" : "rgba(226, 232, 240, 0.65)";
    ctx.fillRect(sx, sy, phase > 0.5 ? 3 : 2, 2);
  }
  const roofRows = tier === 1 ? 12 : tier === 2 ? 14 : 16;
  for (let ry = 0; ry < roofRows; ry++) {
    const rw = 8 + Math.round(ry / roofRows * (w + 6));
    const rx = Math.round(x - rw / 2);
    const py = wallTop - roofRows + ry;
    pxRect(ctx, rx, py, rw, 1, ry % 2 === 0 ? biome.roofMid : biome.roofDark);
    pxRect(ctx, rx, py, Math.max(2, Math.floor(rw * 0.35)), 1, biome.roofLight);
    if (biome.id === "winter" && (ry < 3 || ry === roofRows - 1)) {
      pxRect(ctx, rx, py, rw, 1, ry === roofRows - 1 ? "#e2f1f8" : "#f8fafc");
    } else if (biome.id === "winter" && ry % 3 === 0) {
      pxRect(ctx, rx + 1, py, Math.max(2, Math.floor(rw * 0.55)), 1, "#dbeafe");
    }
  }
  if (tier === 3) {
    pxRect(ctx, x - 6, wallTop - roofRows - 5, 12, 6, biome.woodDark);
    pxRect(ctx, x - 5, wallTop - roofRows - 4, 10, 4, biome.woodMid);
    pxRect(ctx, x - 3, wallTop - roofRows - 7, 6, 3, "#38bdf8");
    pxRect(ctx, x - 2, wallTop - roofRows - 6, 3, 2, "#bae6fd");
  } else if (tier === 2) {
    pxRect(ctx, x - 4, wallTop - 9, 8, 6, biome.woodDark);
    pxRect(ctx, x - 3, wallTop - 8, 6, 4, windowGlow);
  }
  pxRect(ctx, left, wallTop, w, h, biome.woodMid);
  pxRect(ctx, left, wallTop, w, 2, biome.woodDark);
  pxRect(ctx, left, wallTop, 2, h, biome.woodDark);
  pxRect(ctx, left + w - 2, wallTop, 2, h, biome.woodDark);
  pxRect(ctx, left - 1, groundY - 3, w + 2, 3, "#475569");
  pxRect(ctx, left - 1, groundY - 3, w + 2, 1, "#64748b");
  const doorX = left + 6;
  pxRect(ctx, doorX, groundY - 11, 6, 10, biome.woodDark);
  pxRect(ctx, doorX + 1, groundY - 10, 4, 9, biome.woodLight);
  pxRect(ctx, doorX + 4, groundY - 6, 1, 1, "#fbbf24");
  const win1X = left + w - 16;
  pxRect(ctx, win1X, wallTop + 4, 9, 6, biome.woodDark);
  pxRect(ctx, win1X + 1, wallTop + 5, 7, 4, windowGlow);
  pxRect(ctx, win1X + 4, wallTop + 5, 1, 4, biome.woodDark);
  pxRect(ctx, win1X + 1, wallTop + 7, 7, 1, biome.woodDark);
  if (tier >= 2) {
    const win2X = left + 16;
    pxRect(ctx, win2X, wallTop + 4, 7, 6, biome.woodDark);
    pxRect(ctx, win2X + 1, wallTop + 5, 5, 4, windowGlow);
    pxRect(ctx, win2X + 3, wallTop + 5, 1, 4, biome.woodDark);
    pxRect(ctx, win1X, wallTop + 10, 9, 2, biome.woodDark);
    pxRect(ctx, win1X + 1, wallTop + 9, 2, 1, "#86ab54");
    pxRect(ctx, win1X + 4, wallTop + 9, 2, 1, "#f472b6");
    pxRect(ctx, win1X + 7, wallTop + 9, 1, 1, "#facc15");
  }
  pxRect(ctx, left - 3, groundY - 9, 3, 1, biome.woodDark);
  pxRect(ctx, left - 3, groundY - 8, 2, 2, windowGlow);
}
function drawCropSprite(ctx, cx, soilY, crop, stage, tick, reducedMotion) {
  pxRect(ctx, cx - 5, soilY - 1, 10, 2, "#5c3a28");
  pxRect(ctx, cx - 4, soilY - 2, 8, 1, "#754b34");
  const sway = reducedMotion ? 0 : Math.round(Math.sin(tick * 0.07 + cx * 0.2) * 0.6);
  if (stage === 0) {
    pxRect(ctx, cx - 2, soilY - 3, 1, 1, "#d9b578");
    pxRect(ctx, cx + 1, soilY - 3, 1, 1, "#b88c52");
    return;
  }
  if (stage === 1) {
    pxRect(ctx, cx, soilY - 5, 1, 3, "#4d7c3f");
    pxRect(ctx, cx - 2, soilY - 6, 2, 2, "#86ab54");
    pxRect(ctx, cx + 1, soilY - 6, 2, 2, "#6d9948");
    return;
  }
  if (stage === 2) {
    pxRect(ctx, cx + sway, soilY - 8, 1, 6, "#3f6f36");
    pxRect(ctx, cx - 3, soilY - 6, 3, 2, "#6d9948");
    pxRect(ctx, cx + 1, soilY - 7, 3, 2, "#86ab54");
    const budCol = crop === "dewberry" ? "#60a5fa" : crop === "moonfern" ? "#5eead4" : "#f59e0b";
    pxRect(ctx, cx + sway - 1, soilY - 10, 3, 2, budCol);
    return;
  }
  if (crop === "sunroot") {
    pxRect(ctx, cx + sway, soilY - 9, 2, 7, "#4d7c3f");
    pxRect(ctx, cx - 3, soilY - 6, 3, 2, "#6d9948");
    pxRect(ctx, cx + 2, soilY - 7, 3, 2, "#86ab54");
    pxRect(ctx, cx + sway - 2, soilY - 14, 6, 5, "#f59e0b");
    pxRect(ctx, cx + sway - 1, soilY - 15, 4, 7, "#facc15");
    pxRect(ctx, cx + sway, soilY - 13, 2, 3, "#78350f");
  } else if (crop === "dewberry") {
    pxRect(ctx, cx - 3, soilY - 11, 1, 9, "#6e452b");
    pxRect(ctx, cx + 2, soilY - 11, 1, 9, "#6e452b");
    pxRect(ctx, cx - 3, soilY - 10, 6, 4, "#3f6f36");
    pxRect(ctx, cx - 2 + sway, soilY - 12, 5, 4, "#6d9948");
    pxRect(ctx, cx - 2, soilY - 9, 2, 2, "#38bdf8");
    pxRect(ctx, cx + 1, soilY - 8, 2, 2, "#60a5fa");
    pxRect(ctx, cx, soilY - 11, 2, 2, "#bae6fd");
  } else if (crop === "moonfern") {
    pxRect(ctx, cx + sway, soilY - 11, 1, 9, "#0f766e");
    pxRect(ctx, cx - 4 + sway, soilY - 9, 3, 2, "#2dd4bf");
    pxRect(ctx, cx + 2 + sway, soilY - 9, 3, 2, "#2dd4bf");
    pxRect(ctx, cx - 3 + sway, soilY - 12, 2, 2, "#5eead4");
    pxRect(ctx, cx + 1 + sway, soilY - 12, 2, 2, "#5eead4");
    pxRect(ctx, cx + sway, soilY - 14, 2, 2, "#ccfbf1");
  } else {
    for (const dx of [-2, 0, 2]) {
      pxRect(ctx, cx + dx + sway, soilY - 11, 1, 9, "#a16207");
      pxRect(ctx, cx + dx + sway, soilY - 13, 2, 4, "#eab308");
      pxRect(ctx, cx + dx + sway, soilY - 14, 1, 2, "#fef08a");
    }
  }
}
var FOX_FRAME_A = [
  "............",
  "..OO....OO..",
  "..ORROORRO..",
  "..RRRRRRRR..",
  "..RWRRRWRR..",
  "..RRRCCRRR..",
  "...RRRRRR...",
  ".WW.RRRR....",
  "WWWRRRRRR...",
  "OORRRRRRRR..",
  "...RR..RR...",
  "...DD..DD..."
];
var FOX_FRAME_B = [
  "............",
  "..OO....OO..",
  "..ORROORRO..",
  "..RRRRRRRR..",
  "..RDRRRDRR..",
  "..RRRCCRRR..",
  "...RRRRRR...",
  "..W.RRRR....",
  ".WWRRRRRR...",
  ".ORRRRRRRR..",
  "...RR..RR...",
  "..DD....DD.."
];
var OWL_FRAME_A = [
  "............",
  "...DD..DD...",
  "..DDDDDDDD..",
  "..DYYDDYYD..",
  "..DDDCCDDD..",
  "..DDDDDDDD..",
  ".DDWWWWWWDD.",
  ".DWWWWWWWWD.",
  "..DDWWWWDD..",
  "...DDDDDD...",
  "...YY..YY...",
  "............"
];
var OWL_FRAME_B = [
  "............",
  "...DD..DD...",
  "..DDDDDDDD..",
  "..DDDDDDDD..",
  "..DDDCCDDD..",
  "..DDDDDDDD..",
  ".DDWWWWWWDD.",
  ".DWWWWWWWWD.",
  "..DDWWWWDD..",
  "...DDDDDD...",
  "...YY..YY...",
  "............"
];
var WISP_FRAME_A = [
  ".....LL.....",
  "....LLLL....",
  ".....GG.....",
  "...GGGGGG...",
  "..GTTTTTTG..",
  ".GTTWTTWTTG.",
  ".GTTTTTTTTG.",
  "..GTTTTTTG..",
  "...GGGGGG...",
  "....TTTT....",
  ".....TT.....",
  "............"
];
var CAT_FRAME_A = [
  "............",
  "..SS....SS..",
  "..SPSSSSPS..",
  "..SSSSSSSS..",
  "..SYSSSSYS..",
  "..SSSPSSSS..",
  "...SSSSSS...",
  "..SSSSSSSS.S",
  "..SSSSSSSSS.",
  "..SSSSSSSS..",
  "...SS..SS...",
  "...WW..WW..."
];
function drawCompanionSprite(ctx, x, groundY, companion, flipX, tick, reducedMotion) {
  const blink = !reducedMotion && Math.floor(tick / 45) % 9 === 0;
  const bob = !reducedMotion && Math.floor(tick / 14) % 2 === 0 ? -1 : 0;
  const drawY = groundY - 12 + bob;
  if (companion === "fox") {
    const rows = blink ? FOX_FRAME_B : FOX_FRAME_A;
    drawMatrix(
      ctx,
      x - 6,
      drawY,
      rows,
      { O: "#9a3412", R: "#ea580c", W: "#fef3c7", C: "#1e293b", D: "#431407" },
      flipX
    );
  } else if (companion === "owl") {
    const rows = blink ? OWL_FRAME_B : OWL_FRAME_A;
    drawMatrix(
      ctx,
      x - 6,
      drawY,
      rows,
      { D: "#78553a", W: "#f5ead7", Y: "#fbbf24", C: "#d97706" },
      flipX
    );
  } else if (companion === "wisp") {
    const floatY = reducedMotion ? drawY - 2 : drawY - 3 + Math.round(Math.sin(tick * 0.08) * 1.5);
    drawMatrix(
      ctx,
      x - 6,
      floatY,
      WISP_FRAME_A,
      { L: "#86ab54", G: "#10b981", T: "#5eead4", W: "#ecfeff" },
      flipX
    );
  } else {
    drawMatrix(
      ctx,
      x - 6,
      drawY,
      CAT_FRAME_A,
      { S: "#334155", P: "#f4a2b8", Y: "#fbbf24", W: "#e2e8f0" },
      flipX
    );
  }
}
function drawCampfire(ctx, cx, groundY, isFocusRunning, tick, reducedMotion) {
  pxRect(ctx, cx - 5, groundY - 2, 10, 2, "#475569");
  pxRect(ctx, cx - 4, groundY - 3, 8, 2, "#64748b");
  pxRect(ctx, cx - 3, groundY - 3, 6, 1, "#5c3824");
  const f = reducedMotion ? 0 : Math.floor(tick / 6) % 3;
  const h = isFocusRunning ? 8 : 6;
  pxRect(ctx, cx - 3, groundY - 4 - (h - 4), 6, h - 2, "#ea580c");
  pxRect(ctx, cx - 2 + (f === 1 ? 1 : 0), groundY - 4 - (h - 2), 4, h - 2, "#f59e0b");
  pxRect(ctx, cx - 1, groundY - 4 - h + (f === 2 ? 1 : 0), 2, 4, "#fef08a");
  if (isFocusRunning) {
    pxRect(ctx, cx - 6, groundY - 12, 1, 10, "#334155");
    pxRect(ctx, cx + 5, groundY - 12, 1, 10, "#334155");
    pxRect(ctx, cx - 6, groundY - 12, 12, 1, "#475569");
    pxRect(ctx, cx - 3, groundY - 10, 6, 4, "#1e293b");
    pxRect(ctx, cx - 2, groundY - 9, 2, 2, "#64748b");
  }
}
var CRYSTAL_TONE_COLORS = {
  cyan: { hi: "#bae6fd", mid: "#38bdf8", dark: "#0369a1", glow: "rgba(56, 189, 248, 0.25)" },
  amethyst: { hi: "#e9d5ff", mid: "#a855f7", dark: "#6b21a8", glow: "rgba(168, 85, 247, 0.25)" },
  amber: { hi: "#fef08a", mid: "#f59e0b", dark: "#b45309", glow: "rgba(245, 158, 11, 0.25)" },
  emerald: { hi: "#a7f3d0", mid: "#34d399", dark: "#047857", glow: "rgba(52, 211, 153, 0.25)" }
};
function drawLandmarkSprite(ctx, cx, floorY, kind, tone, locked, hovered, tick, reducedMotion) {
  const pal = CRYSTAL_TONE_COLORS[tone];
  const pulse = !reducedMotion && Math.floor(tick / 18) % 2 === 0;
  if (hovered) {
    ctx.fillStyle = "rgba(255, 248, 220, 0.22)";
    ctx.fillRect(cx - 10, floorY - 18, 20, 19);
  }
  if (kind === "crystal") {
    if (!locked) {
      ctx.fillStyle = pal.glow;
      ctx.fillRect(cx - 7, floorY - 15, 14, 15);
    }
    const cHi = locked ? "#64748b" : pal.hi;
    const cMid = locked ? "#475569" : pal.mid;
    const cDk = locked ? "#334155" : pal.dark;
    pxRect(ctx, cx - 5, floorY - 8, 3, 8, cMid);
    pxRect(ctx, cx - 5, floorY - 9, 2, 3, cHi);
    pxRect(ctx, cx - 2, floorY - 14, 4, 14, cMid);
    pxRect(ctx, cx - 1, floorY - 15, 2, 5, cHi);
    pxRect(ctx, cx + 1, floorY - 11, 1, 11, cDk);
    pxRect(ctx, cx + 2, floorY - 10, 3, 10, cMid);
    pxRect(ctx, cx + 2, floorY - 11, 2, 2, cHi);
    pxRect(ctx, cx + 4, floorY - 8, 1, 8, cDk);
    if (!locked && pulse) {
      pxRect(ctx, cx - 6, floorY - 16, 1, 1, cHi);
      pxRect(ctx, cx + 5, floorY - 14, 1, 1, cHi);
    }
    return;
  }
  if (kind === "signpost") {
    pxRect(ctx, cx - 1, floorY - 12, 2, 12, "#5c3824");
    pxRect(ctx, cx - 7, floorY - 14, 14, 7, "#3d2417");
    pxRect(ctx, cx - 6, floorY - 13, 12, 5, "#b97e4a");
    pxRect(ctx, cx - 5, floorY - 12, 10, 1, "#f5ead7");
    pxRect(ctx, cx - 5, floorY - 10, 7, 1, "#f5ead7");
    if (!locked) {
      pxRect(ctx, cx + 5, floorY - 16, 2, 2, pal.mid);
    }
    return;
  }
  if (kind === "tome") {
    pxRect(ctx, cx - 4, floorY - 8, 8, 8, "#475569");
    pxRect(ctx, cx - 3, floorY - 9, 6, 1, "#94a3b8");
    pxRect(ctx, cx - 5, floorY - 13, 10, 4, locked ? "#475569" : "#8a413b");
    pxRect(ctx, cx - 4, floorY - 14, 4, 3, "#f5ead7");
    pxRect(ctx, cx + 1, floorY - 14, 4, 3, "#e2d3b5");
    return;
  }
  pxRect(ctx, cx - 6, floorY - 10, 12, 10, "#5c3824");
  pxRect(ctx, cx - 5, floorY - 9, 10, 3, "#b97e4a");
  pxRect(ctx, cx - 6, floorY - 6, 12, 1, "#3d2417");
  pxRect(ctx, cx - 1, floorY - 7, 2, 3, locked ? "#94a3b8" : "#facc15");
}

// src/world-renderer.ts
var LOGICAL_H = 222;
var SURFACE_Y = 76;
var HORIZON_TOP_H = 82;
var STRATUM_H = 35;
var WorldRenderer = class {
  constructor(canvas, snapshot, settings, focusState) {
    this.logicalW = 240;
    this.scale = 3;
    this.tick = 0;
    this.rafId = null;
    this.lastFrameTs = 0;
    this.hitTargets = [];
    this.hoveredId = null;
    this.companionX = 0.62;
    this.companionDir = 1;
    this.particles = [];
    this.reducedMotion = false;
    this.displayCanvas = canvas;
    this.bufferCanvas = createEl("canvas");
    this.snapshot = snapshot;
    this.settings = settings;
    this.focusState = focusState;
    this.reducedMotion = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.initParticles();
    this.resizeToContainer();
  }
  initParticles() {
    this.particles = [];
    for (let i = 0; i < 22; i++) {
      this.particles.push({
        x: (i * 47 + 13) % 320,
        y: (i * 23 + 7) % 82,
        vx: (i % 3 - 1) * 0.14 + 0.08,
        vy: 0.08 + i % 4 * 0.05,
        size: i % 5 === 0 ? 2 : 1,
        phase: i * 0.7
      });
    }
  }
  updateData(snapshot, settings, focusState) {
    this.snapshot = snapshot;
    this.settings = settings;
    this.focusState = focusState;
    this.renderFrame();
  }
  setHoveredId(id) {
    if (this.hoveredId !== id) {
      this.hoveredId = id;
      this.renderFrame();
    }
  }
  getHitTargets() {
    return this.hitTargets;
  }
  getDimensions() {
    return { logicalW: this.logicalW, logicalH: LOGICAL_H, scale: this.scale };
  }
  resizeToContainer() {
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
  hitTestClientPoint(clientX, clientY) {
    const rect = this.displayCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const lx = (clientX - rect.left) / rect.width * this.logicalW;
    const ly = (clientY - rect.top) / rect.height * LOGICAL_H;
    for (let i = this.hitTargets.length - 1; i >= 0; i--) {
      const t = this.hitTargets[i];
      if (lx >= t.x && lx <= t.x + t.w && ly >= t.y && ly <= t.y + t.h) {
        return t;
      }
    }
    return null;
  }
  startLoop() {
    if (this.rafId !== null) return;
    if (this.reducedMotion) {
      this.renderFrame();
      return;
    }
    const step = (ts) => {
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
  stopLoop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
  stepSimulation() {
    if (this.tick % 2 === 0) {
      const speed = this.focusState.running ? 12e-4 : 24e-4;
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
      if (biome.particleKind === "ember" || biome.particleKind === "spore") {
        pt.y -= pt.vy * 1.4;
        pt.x += Math.sin(this.tick * 0.08 + pt.phase) * 0.35;
        if (pt.y < 14) {
          pt.y = SURFACE_Y - 2;
          pt.x = (pt.x + 73) % this.logicalW;
        }
      } else if (biome.particleKind === "firefly") {
        pt.x += Math.cos(this.tick * 0.05 + pt.phase) * 0.35;
        pt.y += Math.sin(this.tick * 0.07 + pt.phase) * 0.25;
        if (pt.y > SURFACE_Y - 3) pt.y = SURFACE_Y - 12;
        if (pt.y < 18) pt.y = 26;
      } else {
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
  renderToCanvas(targetCtx, width, height) {
    targetCtx.imageSmoothingEnabled = false;
    targetCtx.drawImage(this.bufferCanvas, 0, 0, width, height);
  }
  renderFrame() {
    const ctx = this.bufferCanvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const W = this.logicalW;
    const biome = BIOMES[this.settings.biome] || BIOMES.meadow;
    const phase = resolveTimePhase(this.settings.timeOfDay);
    const sky = biome.skies[phase];
    const isPro = this.settings.license.active && this.settings.license.tier === "pro";
    this.hitTargets = [];
    const skyGrad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
    skyGrad.addColorStop(0, sky.bands[0]);
    skyGrad.addColorStop(0.34, sky.bands[1]);
    skyGrad.addColorStop(0.68, sky.bands[2]);
    skyGrad.addColorStop(1, sky.bands[3]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, SURFACE_Y);
    if (biome.id === "winter" && (phase === "night" || phase === "dusk")) {
      for (let ax = 0; ax < W; ax += 2) {
        const wave = Math.round(14 + Math.sin(ax * 0.045 + this.tick * 0.08) * 5 + Math.cos(ax * 0.025) * 3);
        const h = 5 + ax * 3 % 5;
        ctx.globalAlpha = phase === "night" ? 0.24 : 0.14;
        pxRect(ctx, ax, wave, 2, h, ax % 6 === 0 ? "#38bdf8" : "#34d399");
        pxRect(ctx, ax, wave - 2, 2, 3, "#a7f3d0");
      }
      ctx.globalAlpha = 1;
    }
    if (sky.starAlpha > 0) {
      for (let i = 0; i < 24; i++) {
        const sx = (i * 37 + 11) % (W - 6);
        const syPos = 4 + (i * 19 + 5) % 44;
        const twinkle = !this.reducedMotion && (this.tick + i * 7) % 24 < 4 ? 0.35 : 1;
        ctx.globalAlpha = sky.starAlpha * twinkle;
        pxRect(ctx, sx, syPos, 1, 1, "#f8fafc");
      }
      ctx.globalAlpha = 1;
    }
    const orbX = Math.round(W * 0.82);
    const orbY = phase === "day" ? 16 : 18;
    if (phase === "night" || phase === "dusk") {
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
    const cloudDrift = this.reducedMotion ? 0 : Math.floor(this.tick * 0.08) % (W + 40);
    const clouds = [
      { x: 24, y: 15, w: 24 },
      { x: Math.round(W * 0.45), y: 21, w: 30 },
      { x: Math.round(W * 0.72), y: 12, w: 20 }
    ];
    for (const cl of clouds) {
      const cx = (cl.x + cloudDrift) % (W + 32) - 24;
      pxRect(ctx, cx, cl.y, cl.w, 3, sky.cloudShadow);
      pxRect(ctx, cx + 3, cl.y - 2, cl.w - 6, 3, sky.cloudLight);
      pxRect(ctx, cx + 6, cl.y - 4, Math.max(4, cl.w - 12), 2, sky.cloudLight);
    }
    for (let x = 0; x < W; x++) {
      const farY = Math.round(52 - 6 * Math.sin(x * 0.035) - 3 * Math.cos(x * 0.08));
      pxRect(ctx, x, farY, 1, SURFACE_Y - farY, sky.mtnFar);
      const nearY = Math.round(59 - 4 * Math.sin(x * 0.05 + 1.4) - 3 * Math.cos(x * 0.095));
      pxRect(ctx, x, nearY, 1, SURFACE_Y - nearY, sky.mtnNear);
      if (biome.id === "winter" && farY < 50) {
        pxRect(ctx, x, farY, 1, 2, "#e8f4fa");
      } else if (biome.id === "ember" && x % 3 === 0) {
        ctx.globalAlpha = 0.25 + 0.12 * Math.sin(this.tick * 0.12 + x * 0.2);
        pxRect(ctx, x, SURFACE_Y - 3, 2, 3, "#f97316");
        ctx.globalAlpha = 1;
      }
    }
    const treePositions = [
      { x: 10, h: 16 },
      { x: 22, h: 21 },
      { x: W - 12, h: 19 },
      { x: W - 25, h: 14 }
    ];
    for (const tp of treePositions) {
      drawPineSprite(ctx, tp.x, SURFACE_Y, tp.h, biome);
    }
    if (biome.id === "mycelium") {
      const mushPulse = !this.reducedMotion && Math.sin(this.tick * 0.14) > 0 ? "#a7f3d0" : "#5eead4";
      for (const mx of [35, W - 36, Math.round(W * 0.54)]) {
        pxRect(ctx, mx, SURFACE_Y - 4, 2, 4, "#cbd5e1");
        pxRect(ctx, mx - 3, SURFACE_Y - 7, 8, 3, "#0f766e");
        pxRect(ctx, mx - 2, SURFACE_Y - 8, 6, 2, "#2dd4bf");
        pxRect(ctx, mx - 1, SURFACE_Y - 7, 1, 1, mushPulse);
        pxRect(ctx, mx + 2, SURFACE_Y - 8, 1, 1, "#ccfbf1");
      }
    }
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
    const tierName = this.snapshot.cottageTier === 3 ? "Observatory Manor" : this.snapshot.cottageTier === 2 ? "Guild Study" : "Starter Cabin";
    this.hitTargets.push({
      id: "cottage",
      x: cottageX - 24,
      y: SURFACE_Y - 36,
      w: 48,
      h: 36,
      title: `${this.snapshot.vaultName} \xB7 ${tierName}`,
      subtitle: `${this.snapshot.totalNotes} notes \xB7 ${this.snapshot.totalWords.toLocaleString()} words \xB7 ${this.snapshot.streakDays}d streak`,
      notePath: this.snapshot.crops[0]?.notePath,
      actionLabel: this.snapshot.crops[0]?.notePath ? "Open latest note" : void 0
    });
    const decorList = isPro ? this.settings.placedDecor : [];
    decorList.slice(0, 3).forEach((dec, idx) => {
      const dx = Math.round(W * dec.xNorm);
      if (dec.kind === "lantern") {
        pxRect(ctx, dx, SURFACE_Y - 12, 1, 12, biome.woodDark);
        pxRect(ctx, dx, SURFACE_Y - 12, 3, 1, biome.woodDark);
        pxRect(ctx, dx + 2, SURFACE_Y - 11, 2, 3, sky.windowGlow);
      } else if (dec.kind === "bench") {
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
    const fireX = Math.round(W * 0.48);
    drawCampfire(ctx, fireX, SURFACE_Y, this.focusState.running, this.tick, this.reducedMotion);
    this.hitTargets.push({
      id: "campfire",
      x: fireX - 8,
      y: SURFACE_Y - 14,
      w: 16,
      h: 14,
      title: this.focusState.running ? "Campfire Focus Active" : "Cozy Campfire",
      subtitle: `${this.focusState.completedSessions} focus sessions \xB7 ${this.focusState.focusSparks} sparks`,
      actionLabel: this.focusState.running ? "Click to pause timer" : "Click to ignite focus timer"
    });
    const cropStart = Math.round(W * 0.58);
    const cropSpan = Math.round(W * 0.3);
    const cropCount = Math.min(4, this.snapshot.crops.length);
    for (let i = 0; i < cropCount; i++) {
      const crop = this.snapshot.crops[i];
      const cx = Math.round(cropStart + cropSpan / Math.max(1, cropCount - 1) * i);
      drawCropSprite(ctx, cx, SURFACE_Y, crop.crop, crop.stage, this.tick, this.reducedMotion);
      this.hitTargets.push({
        id: crop.id,
        x: cx - 7,
        y: SURFACE_Y - 16,
        w: 14,
        h: 16,
        title: `${crop.label} (${crop.crop})`,
        subtitle: `Stage ${crop.stage + 1}/4 \xB7 ${crop.progressPct}% toward goal`,
        notePath: crop.notePath,
        actionLabel: crop.notePath ? "Open note" : void 0
      });
    }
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
    for (const pt of this.particles) {
      if (biome.particleKind === "firefly") {
        if (phase === "day") continue;
        const glow = !this.reducedMotion && Math.sin(this.tick * 0.16 + pt.phase) > 0;
        if (!glow && !this.reducedMotion) continue;
        pxRect(ctx, pt.x, pt.y, 1, 1, "#fef08a");
      } else if (biome.particleKind === "leaf") {
        pxRect(ctx, pt.x, pt.y, pt.size, 1, pt.phase % 2 > 1 ? "#e39638" : "#b55628");
      } else if (biome.particleKind === "petal") {
        pxRect(ctx, pt.x, pt.y, pt.size, 1, "#fbcfe8");
      } else if (biome.particleKind === "snow") {
        pxRect(ctx, pt.x, pt.y, pt.size, pt.size, "#f8fafc");
      } else if (biome.particleKind === "spore") {
        pxRect(ctx, pt.x, pt.y, 1, 1, pt.phase % 2 > 1 ? "#5eead4" : "#a7f3d0");
      } else {
        pxRect(ctx, pt.x, pt.y, 1, 1, "#fb923c");
      }
    }
    if (sky.ambientTint !== "rgba(255, 250, 230, 0)") {
      ctx.fillStyle = sky.ambientTint;
      ctx.fillRect(0, 0, W, SURFACE_Y);
    }
    pxRect(ctx, 0, SURFACE_Y, W, 2, biome.grassTop);
    pxRect(ctx, 0, SURFACE_Y + 2, W, 2, biome.grassMid);
    pxRect(ctx, 0, SURFACE_Y + 4, W, HORIZON_TOP_H - (SURFACE_Y + 4), biome.grassDeep);
    for (let x = 2; x < W; x += 6) {
      pxRect(ctx, x, SURFACE_Y - 1, 1, 1, biome.grassTop);
      pxRect(ctx, x + 2, SURFACE_Y + 2, 2, 1, biome.grassTop);
    }
    for (let layer = 0; layer < 4; layer++) {
      const topY = HORIZON_TOP_H + layer * STRATUM_H;
      const floorY = topY + STRATUM_H - 3;
      const st = biome.strata[layer];
      const locked = !isPro && layer >= 2;
      pxRect(ctx, 0, topY, W, STRATUM_H, st.bg);
      ctx.fillStyle = st.brick;
      for (let by = topY + 6; by < floorY; by += 8) {
        const offset = by / 8 % 2 * 8;
        for (let bx = offset; bx < W; bx += 16) {
          ctx.fillRect(bx, by, 12, 1);
          ctx.fillRect(bx, by, 1, 6);
        }
      }
      ctx.fillStyle = st.vein;
      for (let vx = 7; vx < W - 4; vx += 19) {
        ctx.fillRect(vx, topY + 12 + (vx + layer * 5) % 10, 2, 1);
      }
      pxRect(ctx, 0, floorY, W, 1, st.accent);
      pxRect(ctx, 0, floorY + 1, W, 2, st.vein);
      pxRect(ctx, 4, topY, 3, STRATUM_H, biome.woodDark);
      pxRect(ctx, 5, topY, 1, STRATUM_H, biome.woodMid);
      pxRect(ctx, W - 7, topY, 3, STRATUM_H, biome.woodDark);
      pxRect(ctx, W - 6, topY, 1, STRATUM_H, biome.woodMid);
      pxRect(ctx, 4, topY, 10, 2, biome.woodMid);
      pxRect(ctx, W - 14, topY, 10, 2, biome.woodMid);
      const sconceCol = layer < 2 ? "#fbbf24" : st.accent;
      pxRect(ctx, 10, topY + 14, 2, 4, biome.woodDark);
      pxRect(ctx, 10, topY + 12, 2, 2, locked ? "#475569" : sconceCol);
      const labelW = measurePixelText(st.name, 1, 1) + 6;
      pxRect(ctx, 11, topY + 2, labelW, 9, "rgba(15, 23, 42, 0.78)");
      drawPixelText(ctx, st.name, 14, topY + 3, locked ? "#94a3b8" : st.accent, void 0, 1, 1);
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
        const cleanLabel = lm.label.replace(/\.md$/i, "").trim();
        const isPureAscii = /^[\x20-\x7E]+$/.test(cleanLabel);
        if (cleanLabel && W >= 210) {
          const textColor = lm.lockedByFreeTier ? "#94a3b8" : "#f5ead7";
          if (isPureAscii) {
            const safeAscii = cleanLabel.replace(/[^A-Za-z0-9 ._-]/g, "").trim();
            let shortTag = safeAscii;
            if (shortTag.length > 13) {
              const firstBreak = shortTag.slice(0, 14).lastIndexOf(" ");
              shortTag = firstBreak >= 4 ? shortTag.slice(0, firstBreak).trim() : shortTag.slice(0, 12).trim();
            }
            if (shortTag) {
              const tw = measurePixelText(shortTag, 1, 1) + 4;
              const tagX = Math.max(12, Math.min(W - tw - 12, lx - Math.floor(tw / 2)));
              pxRect(ctx, tagX, topY + 11, tw, 9, "rgba(15, 23, 42, 0.80)");
              drawPixelText(ctx, shortTag, tagX + 2, topY + 12, textColor, void 0, 1, 1);
            }
          } else {
            const chars = Array.from(cleanLabel);
            const cjkTag = chars.length > 7 ? `${chars.slice(0, 6).join("")}\u2026` : cleanLabel;
            ctx.save();
            ctx.font = 'bold 7px "Noto Sans CJK SC", "Microsoft YaHei", ui-sans-serif, system-ui, sans-serif';
            ctx.textBaseline = "top";
            const tw = Math.ceil(ctx.measureText(cjkTag).width) + 6;
            const tagX = Math.max(12, Math.min(W - tw - 12, lx - Math.floor(tw / 2)));
            pxRect(ctx, tagX, topY + 11, tw, 9, "rgba(15, 23, 42, 0.82)");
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
          subtitle: lm.lockedByFreeTier ? `Deep Stratum ${layer + 1} \xB7 Pro unlocks deep cavern landmarks` : lm.subtitle,
          notePath: lm.lockedByFreeTier ? void 0 : lm.notePath,
          actionLabel: lm.lockedByFreeTier ? "Unlock Pro Biomes & Strata" : "Open note",
          lockedPro: lm.lockedByFreeTier
        });
      }
      if (locked) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.42)";
        ctx.fillRect(0, topY, W, STRATUM_H);
        const badgeText = W >= 220 ? "PRO \xB7 DEEP STRATUM" : "PRO";
        const bw = measurePixelText(badgeText, 1, 1) + 8;
        const bx = Math.round(W - bw - 11);
        pxRect(ctx, bx, topY + 2, bw, 9, "#1e293b");
        pxRect(ctx, bx, topY + 2, bw, 1, "#475569");
        drawPixelText(ctx, badgeText, bx + 4, topY + 3, "#fbbf24", void 0, 1, 1);
      }
    }
    const outCtx = this.displayCanvas.getContext("2d");
    if (outCtx) {
      outCtx.imageSmoothingEnabled = false;
      outCtx.clearRect(0, 0, this.displayCanvas.width, this.displayCanvas.height);
      outCtx.drawImage(this.bufferCanvas, 0, 0, this.displayCanvas.width, this.displayCanvas.height);
    }
  }
};

// src/postcard-export.ts
function renderPostcardDataUrl(renderer, snapshot, settings) {
  const isPro = settings.license.active && settings.license.tier === "pro";
  const { logicalW } = renderer.getDimensions();
  const scale = isPro ? 4 : 3;
  const worldW = logicalW * scale;
  const worldH = LOGICAL_H * scale;
  const framePad = 12 * scale;
  const footerH = 44 * scale;
  const outW = worldW + framePad * 2;
  const outH = worldH + framePad * 2 + footerH;
  const canvas = createEl("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.imageSmoothingEnabled = false;
  pxRect(ctx, 0, 0, outW, outH, "#3b2418");
  pxRect(ctx, scale, scale, outW - scale * 2, outH - scale * 2, "#b97e4a");
  pxRect(ctx, scale * 2, scale * 2, outW - scale * 4, outH - scale * 4, "#6e452b");
  pxRect(ctx, framePad - scale, framePad - scale, worldW + scale * 2, worldH + scale * 2, "#24160e");
  const tmpWorld = createEl("canvas");
  tmpWorld.width = worldW;
  tmpWorld.height = worldH;
  const tmpCtx = tmpWorld.getContext("2d");
  if (tmpCtx) {
    renderer.renderToCanvas(tmpCtx, worldW, worldH);
    ctx.drawImage(tmpWorld, framePad, framePad);
  }
  const plaqueY = framePad + worldH + 4 * scale;
  const plaqueH = footerH - 4 * scale;
  pxRect(ctx, framePad, plaqueY, worldW, plaqueH, "#f5ead7");
  pxRect(ctx, framePad, plaqueY, worldW, scale, "#dfc8a3");
  pxRect(ctx, framePad, plaqueY + plaqueH - scale, worldW, scale, "#c29f6d");
  const plaqueLogicalW = logicalW;
  const plaqueLogicalH = Math.round(plaqueH / scale);
  const pBuf = createEl("canvas");
  pBuf.width = plaqueLogicalW;
  pBuf.height = plaqueLogicalH;
  const pCtx = pBuf.getContext("2d");
  if (pCtx) {
    pCtx.imageSmoothingEnabled = false;
    const biomeName = (BIOMES[settings.biome] || BIOMES.meadow).name.toUpperCase();
    const title = `${snapshot.vaultName.slice(0, 18).toUpperCase()} \xB7 ${biomeName}`;
    drawPixelText(pCtx, title, 8, 6, "#3b2418", void 0, 1, 1);
    const stats = `${snapshot.totalNotes} NOTES \xB7 ${snapshot.totalWords.toLocaleString()} WORDS \xB7 ${snapshot.streakDays}D STREAK \xB7 ${settings.focusSparks} SPARKS`;
    drawPixelText(pCtx, stats, 8, 19, "#6e452b", void 0, 1, 1);
    if (!isPro) {
      const stamp = "VAULTVALE FOR OBSIDIAN";
      const sw = measurePixelText(stamp, 1, 1);
      if (plaqueLogicalW - sw - 12 > 8) {
        pxRect(pCtx, plaqueLogicalW - sw - 14, plaqueLogicalH - 13, sw + 8, 10, "#3d6f36");
        drawPixelText(pCtx, stamp, plaqueLogicalW - sw - 10, plaqueLogicalH - 11, "#f5ead7", void 0, 1, 1);
      }
    }
    ctx.drawImage(pBuf, framePad, plaqueY, worldW, plaqueH);
  }
  return canvas.toDataURL("image/png");
}

// src/view.ts
var VIEW_TYPE_VAULTVALE = "vaultvale-world-view";
function createSvgIcon(paths, size = 16) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  for (const d of paths) {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  }
  return svg;
}
var VaultValeView = class extends import_obsidian3.ItemView {
  constructor(leaf, host, initialSnapshot) {
    super(leaf);
    this.renderer = null;
    this.resizeObserver = null;
    this.visibilityHandler = null;
    this.canvasEl = null;
    this.inspectorTitleEl = null;
    this.inspectorMetaEl = null;
    this.inspectorBtnEl = null;
    this.timerLabelEl = null;
    this.timerBtnEl = null;
    this.audioBtnEl = null;
    this.statChipsEl = null;
    this.tierBadgeEl = null;
    this.biomeSelectEl = null;
    this.selectedTarget = null;
    this.previewBiome = null;
    this.previewBiomeTimer = null;
    this.audioPreviewTimer = null;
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
  getViewType() {
    return VIEW_TYPE_VAULTVALE;
  }
  getDisplayText() {
    return "VaultVale World";
  }
  getIcon() {
    return "vaultvale-lantern";
  }
  async onOpen() {
    this.renderShell();
    this.snapshot = await this.host.rescanVault();
    this.syncRenderer();
  }
  async onClose() {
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
      document.removeEventListener("visibilitychange", this.visibilityHandler);
      this.visibilityHandler = null;
    }
  }
  async refreshFromVault() {
    this.snapshot = await this.host.rescanVault();
    this.updateMetricsBar();
    this.syncRenderer();
  }
  toggleFocusSession() {
    this.focusCtrl.toggle();
  }
  exportPostcard() {
    if (!this.renderer) return;
    const settings = this.host.getSettings();
    const dataUrl = renderPostcardDataUrl(this.renderer, this.snapshot, settings);
    if (!dataUrl) {
      new import_obsidian3.Notice("Unable to render postcard right now.");
      return;
    }
    const safeVault = (this.snapshot.vaultName || "vault").toLowerCase().replace(/[^a-z0-9-_]+/g, "-");
    const a = this.contentEl.createEl("a", {
      attr: {
        href: dataUrl,
        download: `vaultvale-${safeVault}-${settings.biome}.png`
      }
    });
    a.click();
    a.remove();
    new import_obsidian3.Notice("Saved VaultVale pixel postcard PNG.");
  }
  handleFocusTick(fs) {
    if (this.timerLabelEl) {
      this.timerLabelEl.textContent = formatClock(fs.remainingSeconds);
    }
    if (this.timerBtnEl) {
      this.timerBtnEl.textContent = fs.running ? "Pause" : "Focus";
      this.timerBtnEl.classList.toggle("is-active", fs.running);
    }
    this.renderer?.updateData(this.snapshot, this.host.getSettings(), fs);
  }
  async handleFocusComplete(fs) {
    const settings = this.host.getSettings();
    await this.host.saveSettings({
      focusCompletedSessions: fs.completedSessions,
      focusSparks: fs.focusSparks
    });
    if (isProActive(settings.license)) {
      this.audioSynth.playCompletionChime();
    }
    this.updateMetricsBar();
    new import_obsidian3.Notice(`Campfire Focus complete! Earned sparks (Total: ${fs.focusSparks}).`);
  }
  renderShell() {
    const root = this.contentEl;
    root.empty();
    root.classList.add("vv-root");
    const settings = this.host.getSettings();
    const pro = isProActive(settings.license);
    const hud = root.createDiv({ cls: "vv-hud" });
    const brandGroup = hud.createDiv({ cls: "vv-hud-brand" });
    const titleEl = brandGroup.createSpan({ cls: "vv-title", text: "VaultVale" });
    titleEl.setAttribute("aria-label", "VaultVale Pixel Homestead");
    const tierBadge = brandGroup.createSpan({
      cls: pro ? "vv-tier-pill is-pro" : "vv-tier-pill",
      text: pro ? "PRO" : "FREE"
    });
    tierBadge.title = pro ? settings.license.planLabel : "Free Core (Meadow + 2 Strata)";
    this.tierBadgeEl = tierBadge;
    this.statChipsEl = hud.createDiv({ cls: "vv-stat-row" });
    this.updateMetricsBar();
    const controls = hud.createDiv({ cls: "vv-hud-controls" });
    const focusGroup = controls.createDiv({ cls: "vv-focus-pill" });
    focusGroup.appendChild(createSvgIcon(["M12 2c1 4-2 6-2 10a4 4 0 0 0 8 0c0-3-2-5-2-8-2 2-3 4-4-2Z", "M5 20h14"], 14));
    this.timerLabelEl = focusGroup.createSpan({
      cls: "vv-timer-readout",
      text: formatClock(this.focusCtrl.getState().remainingSeconds)
    });
    this.timerBtnEl = focusGroup.createEl("button", { cls: "vv-btn vv-btn-warm", text: "Focus" });
    this.timerBtnEl.type = "button";
    this.timerBtnEl.addEventListener("click", () => this.focusCtrl.toggle());
    const biomeSel = controls.createEl("select", { cls: "vv-select" });
    biomeSel.setAttribute("aria-label", "Select World Biome");
    Object.keys(BIOMES).forEach((bId) => {
      const b = BIOMES[bId];
      const opt = biomeSel.createEl("option", {
        value: bId,
        text: b.proOnly && !pro ? `${b.name} (Pro)` : b.name
      });
      if (settings.biome === bId) opt.selected = true;
    });
    biomeSel.addEventListener("change", () => {
      void (async () => {
        const chosen = biomeSel.value;
        const curSettings = this.host.getSettings();
        const currentlyPro = isProActive(curSettings.license);
        if (this.previewBiomeTimer !== null) {
          window.clearTimeout(this.previewBiomeTimer);
          this.previewBiomeTimer = null;
        }
        if (BIOMES[chosen].proOnly && !currentlyPro) {
          this.previewBiome = chosen;
          this.syncRenderer();
          new import_obsidian3.Notice(`Previewing ${BIOMES[chosen].name} for 60s \u2014 open Settings to unlock VaultVale Pro permanently.`);
          this.previewBiomeTimer = window.setTimeout(() => {
            this.previewBiome = null;
            this.previewBiomeTimer = null;
            this.syncRenderer();
            new import_obsidian3.Notice("Biome preview ended. Unlock VaultVale Pro in Settings to keep seasonal biomes.");
          }, 6e4);
          return;
        }
        this.previewBiome = null;
        await this.host.saveSettings({ biome: chosen });
        this.syncRenderer();
      })();
    });
    this.biomeSelectEl = biomeSel;
    this.audioBtnEl = controls.createEl("button", { cls: "vv-icon-btn" });
    this.audioBtnEl.type = "button";
    this.audioBtnEl.setAttribute("aria-label", "Toggle Cozy Hearth Audio");
    this.audioBtnEl.title = pro ? "Toggle offline hearth & rain audio" : "Preview Hearth & Rain Audio (15s \xB7 Pro)";
    this.audioBtnEl.appendChild(
      createSvgIcon(["M11 5L6 9H2v6h4l5 4V5Z", "M15.54 8.46a5 5 0 0 1 0 7.07"], 15)
    );
    this.audioBtnEl.addEventListener("click", () => {
      const cur = this.host.getSettings();
      if (this.audioPreviewTimer !== null) {
        window.clearTimeout(this.audioPreviewTimer);
        this.audioPreviewTimer = null;
      }
      if (this.audioSynth.isActive()) {
        this.audioSynth.stop();
        this.audioBtnEl?.classList.remove("is-active");
        return;
      }
      this.audioSynth.start(cur.soundVolume, cur.soundRainMix);
      this.audioBtnEl?.classList.add("is-active");
      if (!isProActive(cur.license)) {
        new import_obsidian3.Notice("Playing 15s Hearth & Rain audio preview \u2014 unlock VaultVale Pro for unlimited playback.");
        this.audioPreviewTimer = window.setTimeout(() => {
          this.audioSynth.stop();
          this.audioBtnEl?.classList.remove("is-active");
          this.audioPreviewTimer = null;
          new import_obsidian3.Notice("Audio preview ended. Open Settings to unlock VaultVale Pro.");
        }, 15e3);
      }
    });
    const cardBtn = controls.createEl("button", { cls: "vv-icon-btn" });
    cardBtn.type = "button";
    cardBtn.setAttribute("aria-label", "Export Pixel Postcard PNG");
    cardBtn.title = "Save pixel postcard PNG";
    cardBtn.appendChild(
      createSvgIcon(["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"], 15)
    );
    cardBtn.addEventListener("click", () => this.exportPostcard());
    const refreshBtn = controls.createEl("button", { cls: "vv-icon-btn" });
    refreshBtn.type = "button";
    refreshBtn.setAttribute("aria-label", "Rescan Vault Notes");
    refreshBtn.title = "Rescan vault notes & tasks";
    refreshBtn.appendChild(
      createSvgIcon(["M21 12a9 9 0 1 1-2.64-6.36", "M21 3v6h-6"], 15)
    );
    refreshBtn.addEventListener("click", () => {
      void this.refreshFromVault();
    });
    const gearBtn = controls.createEl("button", { cls: "vv-icon-btn" });
    gearBtn.type = "button";
    gearBtn.setAttribute("aria-label", "VaultVale Settings & License");
    gearBtn.title = "Open VaultVale settings";
    gearBtn.appendChild(
      createSvgIcon(
        [
          "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
          "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.72 0-1.25.4-1.51 1Z"
        ],
        15
      )
    );
    gearBtn.addEventListener("click", () => this.host.openPluginSettings());
    const stage = root.createDiv({ cls: "vv-stage" });
    this.canvasEl = stage.createEl("canvas", { cls: "vv-canvas" });
    this.canvasEl.setAttribute("tabindex", "0");
    this.canvasEl.setAttribute("aria-label", "Interactive VaultVale Pixel Homestead and Subterranean Knowledge Cavern");
    this.renderer = new WorldRenderer(
      this.canvasEl,
      this.snapshot,
      settings,
      this.focusCtrl.getState()
    );
    this.canvasEl.addEventListener("pointermove", (ev) => {
      if (!this.renderer || !this.canvasEl) return;
      const hit = this.renderer.hitTestClientPoint(ev.clientX, ev.clientY);
      this.renderer.setHoveredId(hit ? hit.id : null);
      this.canvasEl.style.cursor = hit ? "pointer" : "default";
      if (hit) this.showInspector(hit);
    });
    this.canvasEl.addEventListener("pointerleave", () => {
      this.renderer?.setHoveredId(null);
    });
    this.canvasEl.addEventListener("click", (ev) => {
      void (async () => {
        if (!this.renderer) return;
        const hit = this.renderer.hitTestClientPoint(ev.clientX, ev.clientY);
        if (!hit) return;
        this.showInspector(hit);
        if (hit.id === "campfire") {
          this.focusCtrl.toggle();
          return;
        }
        if (hit.lockedPro) {
          new import_obsidian3.Notice("Deep Cavern strata (III & IV) unlock with VaultVale Pro.");
          this.host.openPluginSettings();
          return;
        }
        if (hit.notePath) {
          await this.host.openNote(hit.notePath);
        }
      })();
    });
    const inspector = root.createDiv({ cls: "vv-inspector" });
    const textCol = inspector.createDiv({ cls: "vv-inspector-copy" });
    this.inspectorTitleEl = textCol.createDiv({
      cls: "vv-inspector-title",
      text: `${this.snapshot.vaultName} \xB7 ${this.snapshot.todayWords} words today`
    });
    this.inspectorMetaEl = textCol.createDiv({
      cls: "vv-inspector-meta",
      text: "Hover or click any cottage, crop bed, signpost, or crystal to inspect or open its note."
    });
    this.inspectorBtnEl = inspector.createEl("button", {
      cls: "vv-btn vv-btn-primary",
      text: "Open Note"
    });
    this.inspectorBtnEl.type = "button";
    this.inspectorBtnEl.hidden = true;
    this.inspectorBtnEl.addEventListener("click", () => {
      void (async () => {
        if (!this.selectedTarget) return;
        if (this.selectedTarget.lockedPro) {
          this.host.openPluginSettings();
          return;
        }
        if (this.selectedTarget.id === "campfire") {
          this.focusCtrl.toggle();
          return;
        }
        if (this.selectedTarget.notePath) {
          await this.host.openNote(this.selectedTarget.notePath);
        }
      })();
    });
    const footerStrip = root.createDiv({ cls: "vv-subbar" });
    const compWrap = footerStrip.createDiv({ cls: "vv-subbar-group" });
    compWrap.createSpan({ cls: "vv-subbar-label", text: "Companion" });
    ["fox", "owl", "wisp", "cat"].forEach((cid) => {
      const btn = compWrap.createEl("button", {
        cls: settings.companion === cid ? "vv-chip is-selected" : "vv-chip",
        text: cid.charAt(0).toUpperCase() + cid.slice(1)
      });
      btn.type = "button";
      btn.addEventListener("click", () => {
        void (async () => {
          compWrap.querySelectorAll(".vv-chip").forEach((el) => el.classList.remove("is-selected"));
          btn.classList.add("is-selected");
          await this.host.saveSettings({ companion: cid });
          this.syncRenderer();
        })();
      });
    });
    const skyWrap = footerStrip.createDiv({ cls: "vv-subbar-group" });
    skyWrap.createSpan({ cls: "vv-subbar-label", text: "Sky" });
    ["auto", "dawn", "day", "dusk", "night"].forEach((tp) => {
      const btn = skyWrap.createEl("button", {
        cls: settings.timeOfDay === tp ? "vv-chip is-selected" : "vv-chip",
        text: tp.charAt(0).toUpperCase() + tp.slice(1)
      });
      btn.type = "button";
      btn.addEventListener("click", () => {
        void (async () => {
          skyWrap.querySelectorAll(".vv-chip").forEach((el) => el.classList.remove("is-selected"));
          btn.classList.add("is-selected");
          await this.host.saveSettings({ timeOfDay: tp });
          this.syncRenderer();
        })();
      });
    });
    if (typeof ResizeObserver !== "undefined") {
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
    document.addEventListener("visibilitychange", this.visibilityHandler);
    this.renderer.startLoop();
  }
  showInspector(target) {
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
  updateMetricsBar() {
    if (!this.statChipsEl) return;
    this.statChipsEl.empty();
    const pills = [
      `${this.snapshot.totalNotes} notes`,
      `${this.snapshot.todayWords} today`,
      `${this.snapshot.streakDays}d streak`,
      `${this.snapshot.completedTasks} tasks`
    ];
    for (const label of pills) {
      this.statChipsEl.createSpan({ cls: "vv-metric-pill", text: label });
    }
  }
  syncRenderer(nextSnapshot) {
    if (nextSnapshot) {
      this.snapshot = nextSnapshot;
    }
    const settings = this.host.getSettings();
    const pro = isProActive(settings.license);
    if (this.tierBadgeEl) {
      this.tierBadgeEl.textContent = pro ? "PRO" : "FREE";
      this.tierBadgeEl.classList.toggle("is-pro", pro);
      this.tierBadgeEl.title = pro ? settings.license.planLabel : "Free Core (Meadow + 2 Strata)";
    }
    if (this.audioBtnEl) {
      this.audioBtnEl.title = pro ? "Toggle offline hearth & rain audio" : "Preview Hearth & Rain Audio (15s \xB7 Pro)";
    }
    if (!this.selectedTarget && this.inspectorTitleEl) {
      const tierLabel = this.snapshot.cottageTier === 3 ? "Observatory Manor" : this.snapshot.cottageTier === 2 ? "Guild Study" : "Starter Cabin";
      this.inspectorTitleEl.textContent = `${this.snapshot.vaultName} \xB7 ${this.snapshot.todayWords} words today \xB7 ${tierLabel}`;
    }
    const effectiveBiome = !pro && this.previewBiome ? this.previewBiome : settings.biome;
    const renderSettings = effectiveBiome !== settings.biome ? { ...settings, biome: effectiveBiome } : settings;
    if (this.biomeSelectEl) {
      this.biomeSelectEl.value = effectiveBiome;
      Array.from(this.biomeSelectEl.options).forEach((opt) => {
        const b = BIOMES[opt.value];
        if (b) opt.textContent = b.proOnly && !pro ? `${b.name} (Pro)` : b.name;
      });
    }
    this.renderer?.updateData(this.snapshot, renderSettings, this.focusCtrl.getState());
    this.updateMetricsBar();
  }
};

// src/main.ts
var DEFAULT_SETTINGS = {
  biome: "meadow",
  companion: "fox",
  timeOfDay: "auto",
  dailyWordGoal: 400,
  ambientSoundEnabled: false,
  soundRainMix: 0.45,
  soundVolume: 0.35,
  customFolderStratums: {},
  focusCompletedSessions: 0,
  focusSparks: 0,
  placedDecor: [{ id: "decor-planter", kind: "planter", xNorm: 0.38 }],
  license: createFreeLicenseState()
};
var LANTERN_SVG = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M9 4h6" />
  <path d="M12 2v2" />
  <rect x="6" y="7" width="12" height="12" rx="2" />
  <path d="M12 10c1 2-1.5 3-1 5a2 2 0 0 0 3 0c.5-2-1-3-2-5Z" />
  <path d="M5 19h14" />
</svg>
`;
var VaultValePlugin = class extends import_obsidian4.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULT_SETTINGS };
    this.lastSnapshot = {
      vaultName: "Vault",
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
    this.scanDebounceTimer = null;
  }
  async onload() {
    await this.loadSettings();
    (0, import_obsidian4.addIcon)("vaultvale-lantern", LANTERN_SVG);
    this.registerView(VIEW_TYPE_VAULTVALE, (leaf) => {
      return new VaultValeView(leaf, this, this.lastSnapshot);
    });
    this.addRibbonIcon("vaultvale-lantern", "Open VaultVale World", () => {
      void this.activateWorldView();
    });
    this.addCommand({
      id: "open-world",
      name: "Open Homestead & Subterranean Cavern",
      callback: () => void this.activateWorldView()
    });
    this.addCommand({
      id: "toggle-campfire-focus",
      name: "Start / Pause Campfire Focus Timer",
      callback: async () => {
        await this.activateWorldView();
        this.getActiveViews().forEach((v) => v.toggleFocusSession());
      }
    });
    this.addCommand({
      id: "export-postcard",
      name: "Export Knowledge World Pixel Postcard PNG",
      callback: async () => {
        await this.activateWorldView();
        this.getActiveViews().forEach((v) => v.exportPostcard());
      }
    });
    this.addSettingTab(new VaultValeSettingTab(this.app, this, this));
    const scheduleRescan = (_file) => {
      if (this.scanDebounceTimer !== null) {
        window.clearTimeout(this.scanDebounceTimer);
      }
      this.scanDebounceTimer = window.setTimeout(() => {
        void this.rescanVault().then(() => {
          this.getActiveViews().forEach((v) => v.syncRenderer(this.lastSnapshot));
        });
      }, 650);
    };
    this.registerEvent(this.app.vault.on("modify", scheduleRescan));
    this.registerEvent(this.app.vault.on("create", scheduleRescan));
    this.registerEvent(this.app.vault.on("delete", scheduleRescan));
    this.registerEvent(this.app.vault.on("rename", scheduleRescan));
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
  onunload() {
    if (this.scanDebounceTimer !== null) {
      window.clearTimeout(this.scanDebounceTimer);
      this.scanDebounceTimer = null;
    }
  }
  getSettings() {
    return this.settings;
  }
  async saveSettings(next) {
    this.settings = { ...this.settings, ...next };
    await this.saveData(this.settings);
  }
  async saveAndRefresh(next) {
    await this.saveSettings(next);
    await this.rescanVault();
    this.getActiveViews().forEach((v) => v.syncRenderer(this.lastSnapshot));
  }
  async rescanVault() {
    this.lastSnapshot = await scanObsidianVault(this.app, this.settings);
    return this.lastSnapshot;
  }
  async openNote(notePath) {
    if (!notePath) return;
    try {
      await this.app.workspace.openLinkText(notePath, "", false);
    } catch {
      new import_obsidian4.Notice(`Could not locate note: ${notePath}`);
    }
  }
  openPluginSettings() {
    const appWithSettings = this.app;
    if (appWithSettings.setting) {
      appWithSettings.setting.open();
      appWithSettings.setting.openTabById(this.manifest.id);
    }
  }
  getGumroadTransport() {
    return gumroadRequestTransport;
  }
  getActiveViews() {
    return this.app.workspace.getLeavesOfType(VIEW_TYPE_VAULTVALE).map((leaf) => leaf.view).filter((v) => v instanceof VaultValeView);
  }
  async activateWorldView() {
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_VAULTVALE);
    if (existing.length > 0) {
      await this.app.workspace.revealLeaf(existing[0]);
      return;
    }
    const rightLeaf = this.app.workspace.getRightLeaf(false) || this.app.workspace.getLeaf(true);
    await rightLeaf.setViewState({ type: VIEW_TYPE_VAULTVALE, active: true });
    await this.app.workspace.revealLeaf(rightLeaf);
  }
  async loadSettings() {
    const raw = await this.loadData();
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...raw || {},
      license: {
        ...createFreeLicenseState(),
        ...raw?.license || {}
      }
    };
  }
};
