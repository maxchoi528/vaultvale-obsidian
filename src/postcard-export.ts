import { BIOMES } from './palettes';
import { drawPixelText, measurePixelText, pxRect } from './pixel-sprites';
import { VaultSnapshot, VaultValeSettings } from './types';
import { LOGICAL_H, WorldRenderer } from './world-renderer';

/**
 * Generates a shareable, high-craft Hearthwood-framed Pixel Postcard PNG
 * combining the user's live Homestead + Subterranean Cavern snapshot.
 */
export function renderPostcardDataUrl(
  renderer: WorldRenderer,
  snapshot: VaultSnapshot,
  settings: VaultValeSettings
): string {
  const isPro = settings.license.active && settings.license.tier === 'pro';
  const { logicalW } = renderer.getDimensions();
  const scale = isPro ? 4 : 3;
  const worldW = logicalW * scale;
  const worldH = LOGICAL_H * scale;
  const framePad = 12 * scale;
  const footerH = 44 * scale;

  const outW = worldW + framePad * 2;
  const outH = worldH + framePad * 2 + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;

  // Bevelled Hearthwood Card Frame
  pxRect(ctx, 0, 0, outW, outH, '#3b2418');
  pxRect(ctx, scale, scale, outW - scale * 2, outH - scale * 2, '#b97e4a');
  pxRect(ctx, scale * 2, scale * 2, outW - scale * 4, outH - scale * 4, '#6e452b');
  pxRect(ctx, framePad - scale, framePad - scale, worldW + scale * 2, worldH + scale * 2, '#24160e');

  // Render crisp pixel world into frame
  const tmpWorld = document.createElement('canvas');
  tmpWorld.width = worldW;
  tmpWorld.height = worldH;
  const tmpCtx = tmpWorld.getContext('2d');
  if (tmpCtx) {
    renderer.renderToCanvas(tmpCtx, worldW, worldH);
    ctx.drawImage(tmpWorld, framePad, framePad);
  }

  // Lower Parchment Plaque
  const plaqueY = framePad + worldH + 4 * scale;
  const plaqueH = footerH - 4 * scale;
  pxRect(ctx, framePad, plaqueY, worldW, plaqueH, '#f5ead7');
  pxRect(ctx, framePad, plaqueY, worldW, scale, '#dfc8a3');
  pxRect(ctx, framePad, plaqueY + plaqueH - scale, worldW, scale, '#c29f6d');

  // Render pixel stats inside plaque using an unscaled logical overlay then blit cleanly
  const plaqueLogicalW = logicalW;
  const plaqueLogicalH = Math.round(plaqueH / scale);
  const pBuf = document.createElement('canvas');
  pBuf.width = plaqueLogicalW;
  pBuf.height = plaqueLogicalH;
  const pCtx = pBuf.getContext('2d');
  if (pCtx) {
    pCtx.imageSmoothingEnabled = false;
    const biomeName = (BIOMES[settings.biome] || BIOMES.meadow).name.toUpperCase();
    const title = `${snapshot.vaultName.slice(0, 18).toUpperCase()} · ${biomeName}`;
    drawPixelText(pCtx, title, 8, 6, '#3b2418', undefined, 1, 1);

    const stats = `${snapshot.totalNotes} NOTES · ${snapshot.totalWords.toLocaleString()} WORDS · ${snapshot.streakDays}D STREAK · ${settings.focusSparks} SPARKS`;
    drawPixelText(pCtx, stats, 8, 19, '#6e452b', undefined, 1, 1);

    if (!isPro) {
      const stamp = 'VAULTVALE FOR OBSIDIAN';
      const sw = measurePixelText(stamp, 1, 1);
      if (plaqueLogicalW - sw - 12 > 8) {
        pxRect(pCtx, plaqueLogicalW - sw - 14, plaqueLogicalH - 13, sw + 8, 10, '#3d6f36');
        drawPixelText(pCtx, stamp, plaqueLogicalW - sw - 10, plaqueLogicalH - 11, '#f5ead7', undefined, 1, 1);
      }
    }
    ctx.drawImage(pBuf, framePad, plaqueY, worldW, plaqueH);
  }

  return canvas.toDataURL('image/png');
}
