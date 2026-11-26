import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function loadTsModule(relPath, extraExternal = []) {
  const out = esbuild.buildSync({
    entryPoints: [path.join(ROOT, relPath)],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    external: ['obsidian', ...extraExternal]
  });
  const code = out.outputFiles[0].text;
  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', code);
  fn((id) => {
    if (id === 'obsidian') return {};
    throw new Error(`Unexpected runtime require: ${id}`);
  }, mod, mod.exports);
  return mod.exports;
}

const scanner = loadTsModule('src/vault-scanner.ts');
const license = loadTsModule('src/license.ts');

let passed = 0;
async function check(label, fn) {
  await fn();
  passed++;
  console.log(`[PASS ${String(passed).padStart(2, '0')}] ${label}`);
}

await check('Static IP-cleanliness, no external CDNs, no obfuscation, no innerHTML in src/', () => {
  const banned = [
    /stardew/i,
    /terraria/i,
    /concernedape/i,
    /re-logic/i,
    /fonts\.googleapis/i,
    /innerHTML\s*=/i,
    /eval\s*\(/i
  ];
  const files = [
    path.join(ROOT, 'manifest.json'),
    path.join(ROOT, 'README.md'),
    path.join(ROOT, 'styles.css'),
    ...fs.readdirSync(path.join(ROOT, 'src')).map((f) => path.join(ROOT, 'src', f))
  ];
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    for (const rx of banned) {
      assert.equal(rx.test(content), false, `Forbidden pattern ${rx} found in ${file}`);
    }
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  assert.equal(manifest.isDesktopOnly, false, 'Must remain mobile-compatible (isDesktopOnly: false)');
  assert.equal(fs.existsSync(path.join(ROOT, 'main.js')), true, 'Built main.js must exist');
});

await check('Word counter, task counter, and daily streak calculation behave accurately', () => {
  assert.equal(scanner.countWordsQuick('Hello world from VaultVale 2026!'), 5);
  assert.equal(scanner.countWordsQuick('今天写了十个字'), 7);
  const tasks = scanner.countTaskCheckboxes('- [x] Done one\n* [X] Done two\n- [ ] Open one\n');
  assert.equal(tasks.completed, 2);
  assert.equal(tasks.open, 1);

  const now = new Date('2026-11-26T12:00:00Z').getTime();
  const day = 86400000;
  const streak = scanner.computeStreakDays([now, now - day, now - 2 * day, now - 5 * day], now);
  assert.equal(streak, 3);
});

await check('Vault snapshot builds cottage tiers, crops, and Free vs Pro strata gates', () => {
  const now = new Date('2026-11-26T12:00:00Z').getTime();
  const records = Array.from({ length: 28 }, (_, i) => ({
    path: `Folder${i % 4}/Note-${i}.md`,
    basename: `Note-${i}`,
    folder: `Folder${i % 4}`,
    mtime: now - (i % 5) * 86400000,
    wordCount: 250,
    completedTasks: i % 2,
    openTasks: 1,
    backlinks: (i % 7) * 3
  }));

  const freeSettings = {
    biome: 'meadow',
    companion: 'fox',
    timeOfDay: 'auto',
    dailyWordGoal: 400,
    ambientSoundEnabled: false,
    soundRainMix: 0.45,
    soundVolume: 0.35,
    customFolderStratums: { Folder0: 3 },
    focusCompletedSessions: 0,
    focusSparks: 0,
    placedDecor: [],
    license: license.createFreeLicenseState()
  };

  const freeSnap = scanner.buildSnapshotFromRecords('StudyVault', records, freeSettings, now);
  assert.equal(freeSnap.cottageTier, 2, '28 notes should yield Tier 2 Guild Study');
  assert.equal(freeSnap.crops.length, 4);
  assert.equal(freeSnap.deepestLayerUnlocked, 2);
  assert.equal(
    freeSnap.landmarks.some((l) => l.depthLayer >= 2 && l.lockedByFreeTier === true),
    true,
    'Free mode must lock deep strata 3-4 landmarks'
  );

  const proSettings = {
    ...freeSettings,
    license: { active: true, tier: 'pro', planLabel: 'Pro Lifetime', licenseKey: 'K', email: '', productId: 'P', verifiedAt: now }
  };
  const proSnap = scanner.buildSnapshotFromRecords('StudyVault', records, proSettings, now);
  assert.equal(proSnap.deepestLayerUnlocked, 4);
  assert.equal(
    proSnap.landmarks.every((l) => l.lockedByFreeTier === false),
    true,
    'Pro mode must unlock all 4 strata landmarks'
  );
  const pinned = proSnap.landmarks.find((l) => l.folderPath === 'Folder0');
  assert.equal(pinned?.depthLayer, 3, 'Pro customFolderStratums must honor layer 3 pinning');
});

await check('License engine verifies mocked Gumroad, enforces 3-device limit & owner PBKDF2', async () => {
  const emptyRes = await license.activateProLicense('   ');
  assert.equal(emptyRes.ok, false);

  const overLimit = await license.activateProLicense('TEST-KEY-OVER', {
    async postForm() {
      return { success: true, uses: 4, purchase: { refunded: false, chargebacked: false } };
    }
  });
  assert.equal(overLimit.ok, false);
  assert.match(overLimit.error, /Device limit/);

  const validRes = await license.activateProLicense('test-key-good', {
    async postForm(_url, body) {
      assert.equal(body.includes('license_key=TEST-KEY-GOOD'), true);
      return {
        success: true,
        uses: 1,
        purchase: { email: 'reader@vaultvale.test', refunded: false, chargebacked: false }
      };
    }
  });
  assert.equal(validRes.ok, true);
  assert.equal(validRes.state.tier, 'pro');

  if (process.env.OWNER_TEST_KEY) {
    const ownerRes = await license.activateProLicense(process.env.OWNER_TEST_KEY);
    assert.equal(ownerRes.ok, true);
    assert.equal(ownerRes.state.isOwner, true);
    assert.equal(ownerRes.state.licenseKey, 'OWNER-LOCAL');
  }
});

console.log(`\nALL ${passed} VAULTVALE UNIT CHECKS PASSED.`);
