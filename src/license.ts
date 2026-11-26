import { requestUrl } from 'obsidian';
import { LicenseState } from './types';

/**
 * Clean, unobfuscated Gumroad /v2/licenses/verify client + PBKDF2-SHA256 owner verification.
 * Network disclosure: Outbound requests ONLY go to https://api.gumroad.com/v2/licenses/verify
 * when a user explicitly submits or silently refreshes a paid Pro license key.
 */
export const GUMROAD_CONFIG = {
  LIFETIME_PRODUCT_ID: 'enrTEq73Ee43pHPNRufsEg==',
  MONTHLY_PRODUCT_ID: 'WhnHrZG4NZk-9R_a_j0Hzw==',
  LIFETIME_PERMALINK: 'vaultvale-pro-lifetime',
  MONTHLY_PERMALINK: 'vaultvale-pro-monthly',
  LIFETIME_CHECKOUT_URL: 'https://yujun57.gumroad.com/l/vaultvale-pro-lifetime',
  MONTHLY_CHECKOUT_URL: 'https://yujun57.gumroad.com/l/vaultvale-pro-monthly',
  MAX_USES: 3,
  REVERIFY_INTERVAL_MS: 72 * 60 * 60 * 1000
};

const OWNER_KEY_SALT_HEX = '9fc84149739599a9c3879f4f7e1a50ae';
const OWNER_KEY_HASH_HEX = '104acf5ee06a977a657c65bf89e725aed576fd8411d858f33f283f6609d9139b';
const OWNER_PBKDF2_ITERATIONS = 200000;

export function createFreeLicenseState(): LicenseState {
  return {
    active: false,
    tier: 'free',
    planLabel: 'Free Core',
    licenseKey: '',
    email: '',
    productId: '',
    verifiedAt: 0
  };
}

export function isProActive(state: LicenseState | null | undefined): boolean {
  return Boolean(state && state.active && state.tier === 'pro');
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyOwnerKey(candidate: string): Promise<boolean> {
  try {
    const subtle = typeof crypto !== 'undefined' && crypto.subtle;
    if (!subtle || !candidate) return false;
    const enc = new TextEncoder();
    const baseKey = await subtle.importKey('raw', enc.encode(candidate), 'PBKDF2', false, ['deriveBits']);
    const bits = await subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: hexToBytes(OWNER_KEY_SALT_HEX).buffer as ArrayBuffer,
        iterations: OWNER_PBKDF2_ITERATIONS,
        hash: 'SHA-256'
      },
      baseKey,
      256
    );
    return constantTimeEqual(bytesToHex(new Uint8Array(bits)), OWNER_KEY_HASH_HEX);
  } catch {
    return false;
  }
}

export interface GumroadTransport {
  postForm(url: string, body: string): Promise<Record<string, unknown>>;
}

export const gumroadRequestTransport: GumroadTransport = {
  async postForm(url: string, body: string): Promise<Record<string, unknown>> {
    const res = await requestUrl({
      url,
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      throw: false
    });
    return (res.json || JSON.parse(res.text || '{}')) as Record<string, unknown>;
  }
};

export async function activateProLicense(
  rawKey: string,
  transport: GumroadTransport = gumroadRequestTransport
): Promise<{ ok: boolean; state?: LicenseState; error?: string }> {
  // Trim WITHOUT uppercasing before checking case-sensitive PBKDF2 owner hash
  const trimmed = String(rawKey || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a Gumroad license key.' };
  }

  if (await verifyOwnerKey(trimmed)) {
    return {
      ok: true,
      state: {
        active: true,
        tier: 'pro',
        isOwner: true,
        planLabel: 'Pro Owner Edition',
        licenseKey: 'OWNER-LOCAL',
        email: '',
        productId: 'owner-local',
        verifiedAt: Date.now()
      }
    };
  }

  const key = trimmed.toUpperCase();
  const candidates = [
    {
      label: 'Pro Lifetime',
      id: GUMROAD_CONFIG.LIFETIME_PRODUCT_ID,
      permalink: GUMROAD_CONFIG.LIFETIME_PERMALINK
    },
    {
      label: 'Pro Monthly',
      id: GUMROAD_CONFIG.MONTHLY_PRODUCT_ID,
      permalink: GUMROAD_CONFIG.MONTHLY_PERMALINK
    }
  ];

  let lastError = 'Invalid or expired Gumroad license key.';

  for (const item of candidates) {
    const params = new URLSearchParams();
    if (item.id && !item.id.startsWith('VAULTVALE_')) {
      params.set('product_id', item.id);
    } else {
      params.set('product_permalink', item.permalink);
    }
    params.set('license_key', key);
    params.set('increment_uses_count', 'true');

    try {
      const data = await transport.postForm('https://api.gumroad.com/v2/licenses/verify', params.toString());
      const purchase = (data.purchase || {}) as Record<string, unknown>;
      if (data.success && !purchase.refunded && !purchase.chargebacked) {
        if (Number(data.uses || 0) > GUMROAD_CONFIG.MAX_USES) {
          lastError = `Device limit (${GUMROAD_CONFIG.MAX_USES}/${GUMROAD_CONFIG.MAX_USES}) reached on this key.`;
          continue;
        }
        return {
          ok: true,
          state: {
            active: true,
            tier: 'pro',
            planLabel: item.label,
            licenseKey: key,
            email: String(purchase.email || ''),
            productId: item.id && !item.id.startsWith('VAULTVALE_') ? item.id : item.permalink,
            verifiedAt: Date.now()
          }
        };
      }
      if (typeof data.message === 'string' && data.message) {
        lastError = data.message;
      }
    } catch {
      lastError = 'Unable to reach api.gumroad.com right now.';
    }
  }

  return { ok: false, error: lastError };
}

export async function maybeSilentReverify(
  current: LicenseState,
  transport: GumroadTransport = gumroadRequestTransport
): Promise<LicenseState> {
  if (!current.active || !current.licenseKey || current.isOwner || current.licenseKey === 'OWNER-LOCAL' || current.productId === 'owner-local') {
    return current;
  }
  if (Date.now() - (current.verifiedAt || 0) < GUMROAD_CONFIG.REVERIFY_INTERVAL_MS) {
    return current;
  }
  try {
    const params = new URLSearchParams();
    if (current.productId.includes('==')) {
      params.set('product_id', current.productId);
    } else {
      params.set('product_permalink', current.productId || GUMROAD_CONFIG.LIFETIME_PERMALINK);
    }
    params.set('license_key', current.licenseKey);
    params.set('increment_uses_count', 'false');

    const data = await transport.postForm('https://api.gumroad.com/v2/licenses/verify', params.toString());
    const purchase = (data.purchase || {}) as Record<string, unknown>;
    if (data.success && !purchase.refunded && !purchase.chargebacked) {
      return { ...current, verifiedAt: Date.now() };
    }
    if (data.success === false) {
      return createFreeLicenseState();
    }
  } catch {
    // Preserve offline state on transient network error
  }
  return current;
}
