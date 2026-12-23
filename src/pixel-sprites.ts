import { BiomeDefinition } from './palettes';
import { CompanionId, CropStage, CropType, CrystalTone, LandmarkKind } from './types';

// Crisp 5x7 pixel bitmap font for in-canvas wooden signs, strata titles & postcards
const FONT_5X7: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['10001', '10001', '10001', '11111', '00001', '00001', '00001'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01111', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ':': ['00', '00', '11', '00', '11', '00', '00'],
  '.': ['00', '00', '00', '00', '00', '11', '11'],
  ',': ['00', '00', '00', '00', '00', '01', '10'],
  '-': ['0000', '0000', '0000', '1111', '0000', '0000', '0000'],
  '/': ['0001', '0001', '0010', '0010', '0100', '1000', '1000'],
  '+': ['000', '000', '010', '111', '010', '000', '000'],
  '·': ['00', '00', '00', '11', '00', '00', '00'],
  '%': ['11001', '11010', '00100', '00100', '01011', '10011', '00000'],
  ' ': ['000', '000', '000', '000', '000', '000', '000']
};

export function measurePixelText(text: string, scale = 1, tracking = 1): number {
  let w = 0;
  const upper = text.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    const g = FONT_5X7[upper[i]] || FONT_5X7[' '];
    w += (g[0].length + (i < upper.length - 1 ? tracking : 0)) * scale;
  }
  return w;
}

export function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  shadow?: string,
  scale = 1,
  tracking = 1
): number {
  let cx = Math.round(x);
  const cy = Math.round(y);
  const upper = text.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    const glyph = FONT_5X7[upper[i]] || FONT_5X7[' '];
    const gw = glyph[0].length;
    for (let gy = 0; gy < glyph.length; gy++) {
      const row = glyph[gy];
      for (let gx = 0; gx < gw; gx++) {
        if (row[gx] === '1') {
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

export function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawMatrix(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rows: string[],
  legend: Record<string, string>,
  flipX = false
): void {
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

export function drawPineSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  height: number,
  biome: BiomeDefinition
): void {
  pxRect(ctx, cx - 1, baseY - 4, 2, 4, biome.woodDark);
  if (biome.id === 'blossom' || biome.id === 'autumn') {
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
    if (biome.id === 'blossom') {
      pxRect(ctx, cx - 2, baseY - 1, 1, 1, '#fbcfe8');
      pxRect(ctx, cx + 3, baseY - 1, 2, 1, '#f9a8d4');
    } else {
      pxRect(ctx, cx - 3, baseY - 1, 2, 1, '#e39638');
      pxRect(ctx, cx + 2, baseY - 1, 2, 1, '#b55628');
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
      if (biome.id === 'winter' && dy === 3) {
        pxRect(ctx, cx - rw, y, rw * 2 + 1, 1, '#e8f4fa');
      }
    }
  }
  if (biome.id === 'winter') {
    pxRect(ctx, cx - 1, baseY - 3 - tiers * 4, 2, 2, '#f8fafc');
  }
}

export function drawHomesteadCottage(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  tier: 1 | 2 | 3,
  biome: BiomeDefinition,
  windowGlow: string,
  tick: number
): void {
  const w = tier === 1 ? 34 : tier === 2 ? 44 : 54;
  const h = tier === 1 ? 16 : tier === 2 ? 19 : 22;
  const left = Math.round(x - w / 2);
  const wallTop = groundY - h;

  // Stone chimney
  const chimX = left + w - 10;
  const chimTop = wallTop - 16;
  pxRect(ctx, chimX, chimTop, 5, 16, '#4b5563');
  pxRect(ctx, chimX, chimTop, 2, 16, '#64748b');
  pxRect(ctx, chimX - 1, chimTop - 1, 7, 2, '#94a3b8');

  // Animated pixel chimney smoke curls
  for (let i = 0; i < 3; i++) {
    const phase = ((tick * 0.04 + i * 0.33) % 1);
    const sx = chimX + 1 + Math.round(Math.sin(phase * 5 + i) * 2 + phase * 6);
    const sy = chimTop - 3 - Math.round(phase * 12);
    ctx.fillStyle = phase > 0.65 ? 'rgba(203, 213, 225, 0.35)' : 'rgba(226, 232, 240, 0.65)';
    ctx.fillRect(sx, sy, phase > 0.5 ? 3 : 2, 2);
  }

  // Pitched shingle roof
  const roofRows = tier === 1 ? 12 : tier === 2 ? 14 : 16;
  for (let ry = 0; ry < roofRows; ry++) {
    const rw = 8 + Math.round((ry / roofRows) * (w + 6));
    const rx = Math.round(x - rw / 2);
    const py = wallTop - roofRows + ry;
    pxRect(ctx, rx, py, rw, 1, ry % 2 === 0 ? biome.roofMid : biome.roofDark);
    pxRect(ctx, rx, py, Math.max(2, Math.floor(rw * 0.35)), 1, biome.roofLight);
    if (biome.id === 'winter' && (ry < 3 || ry === roofRows - 1)) {
      pxRect(ctx, rx, py, rw, 1, ry === roofRows - 1 ? '#e2f1f8' : '#f8fafc');
    } else if (biome.id === 'winter' && ry % 3 === 0) {
      pxRect(ctx, rx + 1, py, Math.max(2, Math.floor(rw * 0.55)), 1, '#dbeafe');
    }
  }

  // Tier 3 Observatory cupola / dormer spire
  if (tier === 3) {
    pxRect(ctx, x - 6, wallTop - roofRows - 5, 12, 6, biome.woodDark);
    pxRect(ctx, x - 5, wallTop - roofRows - 4, 10, 4, biome.woodMid);
    pxRect(ctx, x - 3, wallTop - roofRows - 7, 6, 3, '#38bdf8');
    pxRect(ctx, x - 2, wallTop - roofRows - 6, 3, 2, '#bae6fd');
  } else if (tier === 2) {
    // Tier 2 attic dormer window
    pxRect(ctx, x - 4, wallTop - 9, 8, 6, biome.woodDark);
    pxRect(ctx, x - 3, wallTop - 8, 6, 4, windowGlow);
  }

  // Timber & stone cottage walls
  pxRect(ctx, left, wallTop, w, h, biome.woodMid);
  pxRect(ctx, left, wallTop, w, 2, biome.woodDark);
  pxRect(ctx, left, wallTop, 2, h, biome.woodDark);
  pxRect(ctx, left + w - 2, wallTop, 2, h, biome.woodDark);
  // Stone foundation
  pxRect(ctx, left - 1, groundY - 3, w + 2, 3, '#475569');
  pxRect(ctx, left - 1, groundY - 3, w + 2, 1, '#64748b');

  // Arched oak door
  const doorX = left + 6;
  pxRect(ctx, doorX, groundY - 11, 6, 10, biome.woodDark);
  pxRect(ctx, doorX + 1, groundY - 10, 4, 9, biome.woodLight);
  pxRect(ctx, doorX + 4, groundY - 6, 1, 1, '#fbbf24');

  // Glowing lattice window(s)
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
    // Window flower box
    pxRect(ctx, win1X, wallTop + 10, 9, 2, biome.woodDark);
    pxRect(ctx, win1X + 1, wallTop + 9, 2, 1, '#86ab54');
    pxRect(ctx, win1X + 4, wallTop + 9, 2, 1, '#f472b6');
    pxRect(ctx, win1X + 7, wallTop + 9, 1, 1, '#facc15');
  }

  // Porch Lantern
  pxRect(ctx, left - 3, groundY - 9, 3, 1, biome.woodDark);
  pxRect(ctx, left - 3, groundY - 8, 2, 2, windowGlow);
}

export function drawCropSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  soilY: number,
  crop: CropType,
  stage: CropStage,
  tick: number,
  reducedMotion: boolean
): void {
  // Tilled garden bed mound
  pxRect(ctx, cx - 5, soilY - 1, 10, 2, '#5c3a28');
  pxRect(ctx, cx - 4, soilY - 2, 8, 1, '#754b34');

  const sway = reducedMotion ? 0 : Math.round(Math.sin(tick * 0.07 + cx * 0.2) * 0.6);

  if (stage === 0) {
    // Planted seeds peeking from loam
    pxRect(ctx, cx - 2, soilY - 3, 1, 1, '#d9b578');
    pxRect(ctx, cx + 1, soilY - 3, 1, 1, '#b88c52');
    return;
  }

  if (stage === 1) {
    // Tender green sprout
    pxRect(ctx, cx, soilY - 5, 1, 3, '#4d7c3f');
    pxRect(ctx, cx - 2, soilY - 6, 2, 2, '#86ab54');
    pxRect(ctx, cx + 1, soilY - 6, 2, 2, '#6d9948');
    return;
  }

  if (stage === 2) {
    // Leafy stem + young bud
    pxRect(ctx, cx + sway, soilY - 8, 1, 6, '#3f6f36');
    pxRect(ctx, cx - 3, soilY - 6, 3, 2, '#6d9948');
    pxRect(ctx, cx + 1, soilY - 7, 3, 2, '#86ab54');
    const budCol = crop === 'dewberry' ? '#60a5fa' : crop === 'moonfern' ? '#5eead4' : '#f59e0b';
    pxRect(ctx, cx + sway - 1, soilY - 10, 3, 2, budCol);
    return;
  }

  // Stage 3: Full radiant harvest bloom (distinct silhouette per original crop!)
  if (crop === 'sunroot') {
    pxRect(ctx, cx + sway, soilY - 9, 2, 7, '#4d7c3f');
    pxRect(ctx, cx - 3, soilY - 6, 3, 2, '#6d9948');
    pxRect(ctx, cx + 2, soilY - 7, 3, 2, '#86ab54');
    pxRect(ctx, cx + sway - 2, soilY - 14, 6, 5, '#f59e0b');
    pxRect(ctx, cx + sway - 1, soilY - 15, 4, 7, '#facc15');
    pxRect(ctx, cx + sway, soilY - 13, 2, 3, '#78350f');
  } else if (crop === 'dewberry') {
    pxRect(ctx, cx - 3, soilY - 11, 1, 9, '#6e452b');
    pxRect(ctx, cx + 2, soilY - 11, 1, 9, '#6e452b');
    pxRect(ctx, cx - 3, soilY - 10, 6, 4, '#3f6f36');
    pxRect(ctx, cx - 2 + sway, soilY - 12, 5, 4, '#6d9948');
    pxRect(ctx, cx - 2, soilY - 9, 2, 2, '#38bdf8');
    pxRect(ctx, cx + 1, soilY - 8, 2, 2, '#60a5fa');
    pxRect(ctx, cx, soilY - 11, 2, 2, '#bae6fd');
  } else if (crop === 'moonfern') {
    pxRect(ctx, cx + sway, soilY - 11, 1, 9, '#0f766e');
    pxRect(ctx, cx - 4 + sway, soilY - 9, 3, 2, '#2dd4bf');
    pxRect(ctx, cx + 2 + sway, soilY - 9, 3, 2, '#2dd4bf');
    pxRect(ctx, cx - 3 + sway, soilY - 12, 2, 2, '#5eead4');
    pxRect(ctx, cx + 1 + sway, soilY - 12, 2, 2, '#5eead4');
    pxRect(ctx, cx + sway, soilY - 14, 2, 2, '#ccfbf1');
  } else {
    // hearthwheat
    for (const dx of [-2, 0, 2]) {
      pxRect(ctx, cx + dx + sway, soilY - 11, 1, 9, '#a16207');
      pxRect(ctx, cx + dx + sway, soilY - 13, 2, 4, '#eab308');
      pxRect(ctx, cx + dx + sway, soilY - 14, 1, 2, '#fef08a');
    }
  }
}

const FOX_FRAME_A = [
  '............',
  '..OO....OO..',
  '..ORROORRO..',
  '..RRRRRRRR..',
  '..RWRRRWRR..',
  '..RRRCCRRR..',
  '...RRRRRR...',
  '.WW.RRRR....',
  'WWWRRRRRR...',
  'OORRRRRRRR..',
  '...RR..RR...',
  '...DD..DD...'
];

const FOX_FRAME_B = [
  '............',
  '..OO....OO..',
  '..ORROORRO..',
  '..RRRRRRRR..',
  '..RDRRRDRR..',
  '..RRRCCRRR..',
  '...RRRRRR...',
  '..W.RRRR....',
  '.WWRRRRRR...',
  '.ORRRRRRRR..',
  '...RR..RR...',
  '..DD....DD..'
];

const OWL_FRAME_A = [
  '............',
  '...DD..DD...',
  '..DDDDDDDD..',
  '..DYYDDYYD..',
  '..DDDCCDDD..',
  '..DDDDDDDD..',
  '.DDWWWWWWDD.',
  '.DWWWWWWWWD.',
  '..DDWWWWDD..',
  '...DDDDDD...',
  '...YY..YY...',
  '............'
];

const OWL_FRAME_B = [
  '............',
  '...DD..DD...',
  '..DDDDDDDD..',
  '..DDDDDDDD..',
  '..DDDCCDDD..',
  '..DDDDDDDD..',
  '.DDWWWWWWDD.',
  '.DWWWWWWWWD.',
  '..DDWWWWDD..',
  '...DDDDDD...',
  '...YY..YY...',
  '............'
];

const WISP_FRAME_A = [
  '.....LL.....',
  '....LLLL....',
  '.....GG.....',
  '...GGGGGG...',
  '..GTTTTTTG..',
  '.GTTWTTWTTG.',
  '.GTTTTTTTTG.',
  '..GTTTTTTG..',
  '...GGGGGG...',
  '....TTTT....',
  '.....TT.....',
  '............'
];

const CAT_FRAME_A = [
  '............',
  '..SS....SS..',
  '..SPSSSSPS..',
  '..SSSSSSSS..',
  '..SYSSSSYS..',
  '..SSSPSSSS..',
  '...SSSSSS...',
  '..SSSSSSSS.S',
  '..SSSSSSSSS.',
  '..SSSSSSSS..',
  '...SS..SS...',
  '...WW..WW...'
];

export function drawCompanionSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  companion: CompanionId,
  flipX: boolean,
  tick: number,
  reducedMotion: boolean
): void {
  const blink = !reducedMotion && Math.floor(tick / 45) % 9 === 0;
  const bob = !reducedMotion && Math.floor(tick / 14) % 2 === 0 ? -1 : 0;
  const drawY = groundY - 12 + bob;

  if (companion === 'fox') {
    const rows = blink ? FOX_FRAME_B : FOX_FRAME_A;
    drawMatrix(
      ctx,
      x - 6,
      drawY,
      rows,
      { O: '#9a3412', R: '#ea580c', W: '#fef3c7', C: '#1e293b', D: '#431407' },
      flipX
    );
  } else if (companion === 'owl') {
    const rows = blink ? OWL_FRAME_B : OWL_FRAME_A;
    drawMatrix(
      ctx,
      x - 6,
      drawY,
      rows,
      { D: '#78553a', W: '#f5ead7', Y: '#fbbf24', C: '#d97706' },
      flipX
    );
  } else if (companion === 'wisp') {
    const floatY = reducedMotion ? drawY - 2 : drawY - 3 + Math.round(Math.sin(tick * 0.08) * 1.5);
    drawMatrix(
      ctx,
      x - 6,
      floatY,
      WISP_FRAME_A,
      { L: '#86ab54', G: '#10b981', T: '#5eead4', W: '#ecfeff' },
      flipX
    );
  } else {
    drawMatrix(
      ctx,
      x - 6,
      drawY,
      CAT_FRAME_A,
      { S: '#334155', P: '#f4a2b8', Y: '#fbbf24', W: '#e2e8f0' },
      flipX
    );
  }
}

export function drawCampfire(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  isFocusRunning: boolean,
  tick: number,
  reducedMotion: boolean
): void {
  // Stone ring & crossed oak logs
  pxRect(ctx, cx - 5, groundY - 2, 10, 2, '#475569');
  pxRect(ctx, cx - 4, groundY - 3, 8, 2, '#64748b');
  pxRect(ctx, cx - 3, groundY - 3, 6, 1, '#5c3824');

  // Flame frame
  const f = reducedMotion ? 0 : Math.floor(tick / 6) % 3;
  const h = isFocusRunning ? 8 : 6;
  pxRect(ctx, cx - 3, groundY - 4 - (h - 4), 6, h - 2, '#ea580c');
  pxRect(ctx, cx - 2 + (f === 1 ? 1 : 0), groundY - 4 - (h - 2), 4, h - 2, '#f59e0b');
  pxRect(ctx, cx - 1, groundY - 4 - h + (f === 2 ? 1 : 0), 2, 4, '#fef08a');

  // Focus iron kettle stand when active
  if (isFocusRunning) {
    pxRect(ctx, cx - 6, groundY - 12, 1, 10, '#334155');
    pxRect(ctx, cx + 5, groundY - 12, 1, 10, '#334155');
    pxRect(ctx, cx - 6, groundY - 12, 12, 1, '#475569');
    pxRect(ctx, cx - 3, groundY - 10, 6, 4, '#1e293b');
    pxRect(ctx, cx - 2, groundY - 9, 2, 2, '#64748b');
  }
}

const CRYSTAL_TONE_COLORS: Record<CrystalTone, { hi: string; mid: string; dark: string; glow: string }> = {
  cyan: { hi: '#bae6fd', mid: '#38bdf8', dark: '#0369a1', glow: 'rgba(56, 189, 248, 0.25)' },
  amethyst: { hi: '#e9d5ff', mid: '#a855f7', dark: '#6b21a8', glow: 'rgba(168, 85, 247, 0.25)' },
  amber: { hi: '#fef08a', mid: '#f59e0b', dark: '#b45309', glow: 'rgba(245, 158, 11, 0.25)' },
  emerald: { hi: '#a7f3d0', mid: '#34d399', dark: '#047857', glow: 'rgba(52, 211, 153, 0.25)' }
};

export function drawLandmarkSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  floorY: number,
  kind: LandmarkKind,
  tone: CrystalTone,
  locked: boolean,
  hovered: boolean,
  tick: number,
  reducedMotion: boolean
): void {
  const pal = CRYSTAL_TONE_COLORS[tone];
  const pulse = !reducedMotion && Math.floor(tick / 18) % 2 === 0;

  if (hovered) {
    ctx.fillStyle = 'rgba(255, 248, 220, 0.22)';
    ctx.fillRect(cx - 10, floorY - 18, 20, 19);
  }

  if (kind === 'crystal') {
    if (!locked) {
      ctx.fillStyle = pal.glow;
      ctx.fillRect(cx - 7, floorY - 15, 14, 15);
    }
    const cHi = locked ? '#64748b' : pal.hi;
    const cMid = locked ? '#475569' : pal.mid;
    const cDk = locked ? '#334155' : pal.dark;
    // Left shard
    pxRect(ctx, cx - 5, floorY - 8, 3, 8, cMid);
    pxRect(ctx, cx - 5, floorY - 9, 2, 3, cHi);
    // Center tall shard
    pxRect(ctx, cx - 2, floorY - 14, 4, 14, cMid);
    pxRect(ctx, cx - 1, floorY - 15, 2, 5, cHi);
    pxRect(ctx, cx + 1, floorY - 11, 1, 11, cDk);
    // Right shard
    pxRect(ctx, cx + 2, floorY - 10, 3, 10, cMid);
    pxRect(ctx, cx + 2, floorY - 11, 2, 2, cHi);
    pxRect(ctx, cx + 4, floorY - 8, 1, 8, cDk);
    if (!locked && pulse) {
      pxRect(ctx, cx - 6, floorY - 16, 1, 1, cHi);
      pxRect(ctx, cx + 5, floorY - 14, 1, 1, cHi);
    }
    return;
  }

  if (kind === 'signpost') {
    pxRect(ctx, cx - 1, floorY - 12, 2, 12, '#5c3824');
    pxRect(ctx, cx - 7, floorY - 14, 14, 7, '#3d2417');
    pxRect(ctx, cx - 6, floorY - 13, 12, 5, '#b97e4a');
    pxRect(ctx, cx - 5, floorY - 12, 10, 1, '#f5ead7');
    pxRect(ctx, cx - 5, floorY - 10, 7, 1, '#f5ead7');
    if (!locked) {
      pxRect(ctx, cx + 5, floorY - 16, 2, 2, pal.mid);
    }
    return;
  }

  if (kind === 'tome') {
    pxRect(ctx, cx - 4, floorY - 8, 8, 8, '#475569');
    pxRect(ctx, cx - 3, floorY - 9, 6, 1, '#94a3b8');
    pxRect(ctx, cx - 5, floorY - 13, 10, 4, locked ? '#475569' : '#8a413b');
    pxRect(ctx, cx - 4, floorY - 14, 4, 3, '#f5ead7');
    pxRect(ctx, cx + 1, floorY - 14, 4, 3, '#e2d3b5');
    return;
  }

  // chest
  pxRect(ctx, cx - 6, floorY - 10, 12, 10, '#5c3824');
  pxRect(ctx, cx - 5, floorY - 9, 10, 3, '#b97e4a');
  pxRect(ctx, cx - 6, floorY - 6, 12, 1, '#3d2417');
  pxRect(ctx, cx - 1, floorY - 7, 2, 3, locked ? '#94a3b8' : '#facc15');
}
