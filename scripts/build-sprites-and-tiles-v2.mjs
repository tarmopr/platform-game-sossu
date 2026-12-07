import path from 'node:path';
import sharp from 'sharp';

/**
 * Unified 16-bit SNES pixel-art upgrade module for all Tier-B sprites, bosses, tiles, props & projectiles.
 * Every asset uses crisp 2x HD pixel density, dark hue-shifted outlines, and multi-tone shading
 * so EVERY element across Worlds 1-4 matches Sõssu, the woodland critters, and the lush backdrops.
 */

function createCanvas(w, h) {
  return { w, h, data: new Uint8Array(w * h * 4) };
}

function setPx(c, x, y, hex, a = 255) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= c.w || iy >= c.h) return;
  const i = (iy * c.w + ix) * 4;
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  if (a >= 255 || c.data[i + 3] === 0) {
    c.data[i] = r;
    c.data[i + 1] = g;
    c.data[i + 2] = b;
    c.data[i + 3] = a;
  } else {
    const f = a / 255;
    c.data[i] = Math.round(r * f + c.data[i] * (1 - f));
    c.data[i + 1] = Math.round(g * f + c.data[i + 1] * (1 - f));
    c.data[i + 2] = Math.round(b * f + c.data[i + 2] * (1 - f));
    c.data[i + 3] = Math.min(255, c.data[i + 3] + a);
  }
}

function rect(c, x, y, w, h, hex, a = 255) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(c.w, Math.floor(x + w));
  const y1 = Math.min(c.h, Math.floor(y + h));
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      setPx(c, px, py, hex, a);
    }
  }
}

function circle(c, cx, cy, r, hex, a = 255) {
  const x0 = Math.max(0, Math.floor(cx - r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const x1 = Math.min(c.w - 1, Math.ceil(cx + r));
  const y1 = Math.min(c.h - 1, Math.ceil(cy + r));
  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      if ((px - cx) ** 2 + (py - cy) ** 2 <= r * r) {
        setPx(c, px, py, hex, a);
      }
    }
  }
}

function ellipse(c, cx, cy, rx, ry, hex, a = 255) {
  const x0 = Math.max(0, Math.floor(cx - rx));
  const y0 = Math.max(0, Math.floor(cy - ry));
  const x1 = Math.min(c.w - 1, Math.ceil(cx + rx));
  const y1 = Math.min(c.h - 1, Math.ceil(cy + ry));
  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      const d = ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2;
      if (d <= 1) setPx(c, px, py, hex, a);
    }
  }
}

function line(c, x0, y0, x1, y1, hex, thickness = 1) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    if (thickness <= 1) setPx(c, x, y, hex);
    else circle(c, x, y, thickness * 0.5, hex);
  }
}

function outline(c, hex) {
  const copy = Uint8Array.from(c.data);
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (let y = 0; y < c.h; y++) {
    for (let x = 0; x < c.w; x++) {
      if (copy[(y * c.w + x) * 4 + 3] > 20) continue;
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < c.w && ny < c.h) {
          if (copy[(ny * c.w + nx) * 4 + 3] > 20) {
            setPx(c, x, y, hex);
            break;
          }
        }
      }
    }
  }
}

function hash2d(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

async function save2x(c, outPath) {
  await sharp(Buffer.from(c.data), { raw: { width: c.w, height: c.h, channels: 4 } })
    .resize(c.w * 2, c.h * 2, { kernel: sharp.kernel.nearest })
    .png()
    .toFile(outPath);
}

async function saveStrip2x(frames, outPath) {
  const fw = frames[0].w * 2;
  const fh = frames[0].h * 2;
  const comps = [];
  for (let i = 0; i < frames.length; i++) {
    const buf = await sharp(Buffer.from(frames[i].data), {
      raw: { width: frames[i].w, height: frames[i].h, channels: 4 },
    })
      .resize(fw, fh, { kernel: sharp.kernel.nearest })
      .png()
      .toBuffer();
    comps.push({ input: buf, left: i * fw, top: 0 });
  }
  await sharp({
    create: { width: fw * frames.length, height: fh, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite(comps)
    .png()
    .toFile(outPath);
}

async function saveRawStrip(frameBufs, fw, fh, outPath) {
  const comps = [];
  for (let i = 0; i < frameBufs.length; i++) {
    const png = await sharp(frameBufs[i], { raw: { width: fw, height: fh, channels: 4 } })
      .png()
      .toBuffer();
    comps.push({ input: png, left: i * fw, top: 0 });
  }
  await sharp({
    create: { width: fw * frameBufs.length, height: fh, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite(comps)
    .png()
    .toFile(outPath);
}

/**
 * Paint a rich organic 16-bit soil & embedded rounded pebbles texture (NO flat Lego bricks!).
 */
function paintOrganicSoil(c, startY, pal) {
  for (let y = startY; y < c.h; y++) {
    for (let x = 0; x < c.w; x++) {
      const n = hash2d(x, y);
      let col = pal.base;
      if (n > 0.82) col = pal.light;
      else if (n < 0.16) col = pal.dark;
      else if (n > 0.56) col = pal.mid;
      // Subtle strata darkening toward bottom
      if (y > 24 && n < 0.4) col = pal.dark;
      setPx(c, x, y, col);
    }
  }
  // Organic rounded embedded stones & roots (tileable across 32x32 edges!)
  const stones = [
    [5, startY + 5, 4.2, 2.8],
    [18, startY + 4, 5.0, 3.0],
    [28, startY + 9, 3.8, 2.6],
    [11, startY + 13, 4.8, 3.2],
    [23, startY + 18, 4.6, 3.0],
    [4, startY + 21, 4.0, 2.8],
  ];
  for (const [sx, sy, rx, ry] of stones) {
    if (sy - ry < startY || sy + ry >= c.h + 2) continue;
    ellipse(c, sx, sy + 0.6, rx + 0.6, ry + 0.6, pal.outline);
    ellipse(c, sx, sy, rx, ry, pal.stoneMid);
    ellipse(c, sx - 0.8, sy - 0.8, rx * 0.65, ry * 0.52, pal.stoneHi);
  }
  // Tiny root accents
  if (startY >= 6) {
    setPx(c, 9, startY + 1, pal.root);
    setPx(c, 10, startY + 2, pal.root);
    setPx(c, 10, startY + 3, pal.root);
    setPx(c, 24, startY + 1, pal.root);
    setPx(c, 23, startY + 2, pal.root);
  }
}

/**
 * PART 1: Upgrade ALL Tiles across Worlds 1-4 to lush 16-bit SNES pixel craft!
 */
export async function buildUpgradedTiles({ OUT_DIR }) {
  const tilesDir = path.join(OUT_DIR, 'tiles');

  const forestSoil = {
    base: 0x6b3c20,
    mid: 0x7d4827,
    light: 0x945832,
    dark: 0x4d2814,
    outline: 0x361a0c,
    stoneMid: 0x875436,
    stoneHi: 0xad724d,
    root: 0x3b1f10,
  };

  // 1. World 1 Pine Forest Grass Top & Soil Fill (32x32 -> 64x64)
  const fTop = createCanvas(32, 32);
  paintOrganicSoil(fTop, 8, forestSoil);
  // Dark shadow directly under lush overhanging turf
  rect(fTop, 0, 9, 32, 2, 0x33190c);
  // Multi-tone lush emerald grass blades & dappled sunlit turf
  for (let x = 0; x < 32; x++) {
    const drop = 8 + Math.round(Math.sin(x * 0.65) * 1.6 + Math.cos(x * 1.4) * 1.1);
    setPx(fTop, x, 0, 0x162919);
    setPx(fTop, x, 1, x % 3 === 0 ? 0x8cf252 : 0x67db3b);
    for (let y = 2; y <= drop; y++) {
      let col = y < 4 ? 0x52c736 : y < 7 ? 0x2f9c2e : 0x1c7026;
      if (y === drop) col = 0x133018;
      else if ((x + y) % 5 === 0 && y < 6) col = 0x7be846;
      setPx(fTop, x, y, col);
    }
    // Tiny sunlit clover/grass speckles
    if (x % 9 === 3) setPx(fTop, x, 3, 0xbcf774);
  }
  await save2x(fTop, path.join(tilesDir, 'tile-forest-top.png'));

  const fDirt = createCanvas(32, 32);
  paintOrganicSoil(fDirt, 0, forestSoil);
  await save2x(fDirt, path.join(tilesDir, 'tile-forest-dirt.png'));

  // 2. World 2 Autumn Leaves Top & Soil Fill (32x32 -> 64x64)
  const autumnSoil = {
    base: 0x593122,
    mid: 0x6b3c29,
    light: 0x824b35,
    dark: 0x3d1e15,
    outline: 0x2b130d,
    stoneMid: 0x754534,
    stoneHi: 0x995e48,
    root: 0x2e150e,
  };
  const aTop = createCanvas(32, 32);
  paintOrganicSoil(aTop, 8, autumnSoil);
  rect(aTop, 0, 9, 32, 2, 0x2b130d);
  for (let x = 0; x < 32; x++) {
    const drop = 8 + Math.round(Math.sin(x * 0.72 + 1) * 1.6 + Math.cos(x * 1.5) * 1.1);
    setPx(aTop, x, 0, 0x29110d);
    setPx(aTop, x, 1, x % 4 === 0 ? 0xffd24c : 0xffa02b);
    for (let y = 2; y <= drop; y++) {
      let col = y < 4 ? 0xf27d24 : y < 7 ? 0xd44a1c : 0x9e2919;
      if (y === drop) col = 0x29110d;
      else if ((x * 3 + y) % 7 === 0 && y < 6) col = 0xffc63d;
      else if ((x * 5 + y) % 9 === 0 && y < 6) col = 0xc72828;
      setPx(aTop, x, y, col);
    }
  }
  await save2x(aTop, path.join(tilesDir, 'tile-autumn-top.png'));

  const aDirt = createCanvas(32, 32);
  paintOrganicSoil(aDirt, 0, autumnSoil);
  await save2x(aDirt, path.join(tilesDir, 'tile-autumn-dirt.png'));

  // 3. World 3 Living Room Seamless Warm Honey-Oak Hardwood Floor (32x32 -> 64x64)
  // High-contrast sunlit oak top trim + rich plank seams so playable floors pop cleanly off the cozy room!
  const lWood = createCanvas(32, 32);
  for (let row = 0; row < 4; row++) {
    const py = row * 8;
    const base = row % 2 === 0 ? 0xb37144 : 0x9e6038;
    const hi = row % 2 === 0 ? 0xcf8955 : 0xbd784a;
    const lo = 0x6b3a1e;
    rect(lWood, 0, py, 32, 8, base);
    rect(lWood, 0, py, 32, 1, row === 0 ? 0xf5c384 : hi);
    if (row === 0) {
      rect(lWood, 0, 1, 32, 2, 0xf2bf7e);
      rect(lWood, 0, 3, 32, 1, 0xd49155);
    }
    rect(lWood, 0, py + 7, 32, 1, lo);
    const jointX = (row * 11 + 5) % 28;
    rect(lWood, jointX, py, 1, 8, lo);
    rect(lWood, jointX + 1, py + 1, 1, 6, hi);
    for (let gx = 2; gx < 30; gx += 7) {
      const gy = py + 2 + ((gx + row) % 4);
      rect(lWood, gx, gy, 4, 1, gx % 2 === 0 ? hi : 0x874e2a);
    }
    setPx(lWood, Math.max(0, jointX - 2), py + 2, 0x452414);
    setPx(lWood, Math.max(0, jointX - 2), py + 5, 0x452414);
  }
  rect(lWood, 0, 0, 32, 1, 0x24120a);
  await save2x(lWood, path.join(tilesDir, 'tile-living-wood.png'));

  // 4. World 3 Sinking Ornate Persian Carpet Platform (64x18 -> 128x36)
  const carpet = createCanvas(64, 18);
  rect(carpet, 3, 2, 58, 14, 0x8c2026);
  rect(carpet, 4, 3, 56, 12, 0xba3036);
  rect(carpet, 5, 3, 54, 2, 0xde4f52); // woven top highlight
  rect(carpet, 6, 5, 52, 8, 0x254973); // deep indigo field
  rect(carpet, 8, 6, 48, 6, 0xd9a13b); // golden inner border
  rect(carpet, 10, 7, 44, 4, 0x1e3c61); // inner jewel runner
  for (let x = 12; x <= 48; x += 8) {
    // Ornate woven diamond medallions
    rect(carpet, x, 7, 4, 4, 0xc7343a);
    setPx(carpet, x + 1, 8, 0xfff0b8);
    setPx(carpet, x + 2, 8, 0xffe073);
    setPx(carpet, x + 1, 9, 0xffe073);
    setPx(carpet, x + 2, 9, 0xfff0b8);
  }
  // Golden braided fringe tassels on both ends
  for (let y = 3; y <= 14; y += 2) {
    rect(carpet, 0, y, 3, 1, y % 4 === 1 ? 0xffe58c : 0xd9a13b);
    rect(carpet, 61, y, 3, 1, y % 4 === 1 ? 0xffe58c : 0xd9a13b);
  }
  outline(carpet, 0x1d1324);
  await save2x(carpet, path.join(tilesDir, 'tile-living-carpet.png'));

  // 5. World 3 Plush Tufted Velvet Sofa Cushion (48x20 -> 96x40)
  const cushion = createCanvas(48, 20);
  ellipse(cushion, 24, 11, 22, 8, 0x821e30);
  ellipse(cushion, 24, 9.5, 21, 7, 0xb82e43);
  ellipse(cushion, 24, 7, 18, 4.2, 0xde5062);
  ellipse(cushion, 24, 5.5, 13, 2, 0xf58492);
  // Piping trim line around pillow seam
  rect(cushion, 4, 13, 40, 1, 0x631424);
  rect(cushion, 5, 14, 38, 1, 0xc94256);
  // Two plush recessed tufted buttons with soft shadow rings
  for (const bx of [15, 33]) {
    circle(cushion, bx, 9, 2.5, 0x6b1727);
    circle(cushion, bx, 9, 1.4, 0x9e2538);
    setPx(cushion, bx - 1, 8, 0xe86b7b);
  }
  outline(cushion, 0x1c101b);
  await save2x(cushion, path.join(tilesDir, 'tile-sofa-cushion.png'));

  // 6. World 4 Snow-Topped Nordic Fieldstone Tile & Fill (32x32 -> 64x64)
  const paintNordicStone = (c, startY) => {
    rect(c, 0, startY, 32, 32 - startY, 0x243352); // deep frosty mortar
    const rows = [
      { y: startY, h: 7, blocks: [[0, 10], [11, 11], [23, 9]] },
      { y: startY + 8, h: 7, blocks: [[0, 6], [7, 12], [20, 12]] },
      { y: startY + 16, h: 8, blocks: [[0, 13], [14, 9], [24, 8]] },
    ];
    for (const r of rows) {
      if (r.y >= 32) continue;
      for (const [bx, bw] of r.blocks) {
        const hh = Math.min(r.h, 32 - r.y);
        rect(c, bx, r.y, bw, hh, 0x3b527a);
        rect(c, bx + 1, r.y + 1, Math.max(1, bw - 2), Math.max(1, hh - 2), 0x4b6896);
        rect(c, bx + 1, r.y, Math.max(1, bw - 2), 1, 0x7394c4); // frosted top rim
        rect(c, bx, r.y + hh - 1, bw, 1, 0x263859); // shaded stone bottom
        if (bw >= 9 && hh >= 5) {
          setPx(c, bx + 3, r.y + 2, 0x89add9);
          setPx(c, bx + bw - 3, r.y + 3, 0x364d75);
        }
      }
    }
  };

  const snowTop = createCanvas(32, 32);
  paintNordicStone(snowTop, 10);
  // Sculpted pillowy 5-tone snow overhang + shimmering icicles!
  for (let x = 0; x < 32; x++) {
    const drop = 9 + Math.round(Math.sin(x * 0.55) * 1.5 + Math.cos(x * 1.2) * 1.0);
    setPx(snowTop, x, 0, 0x1b3359);
    setPx(snowTop, x, 1, 0xffffff);
    setPx(snowTop, x, 2, 0xf2faff);
    for (let y = 3; y <= drop; y++) {
      let col = y < 6 ? 0xdcf0ff : y < 8 ? 0xb3d6f5 : 0x80aee0;
      if (y === drop) col = 0x233b63;
      setPx(snowTop, x, y, col);
    }
  }
  // Sparkling icicle drops along overhang
  for (const [ix, len] of [[4, 4], [11, 3], [19, 5], [27, 3]]) {
    rect(snowTop, ix, 9, 2, len, 0x87d4ff);
    rect(snowTop, ix, 9, 1, len, 0xe8fbff);
    setPx(snowTop, ix, 9 + len, 0x4098d9);
  }
  await save2x(snowTop, path.join(tilesDir, 'snow-top.png'));

  const snowFill = createCanvas(32, 32);
  paintNordicStone(snowFill, 0);
  paintNordicStone(snowFill, 24);
  await save2x(snowFill, path.join(tilesDir, 'snow-fill.png'));

  // 7. World 4 Translucent Sparkling Glacier Ice Platform (32x32 -> 64x64)
  const iceTop = createCanvas(32, 32);
  rect(iceTop, 0, 0, 32, 32, 0x3ba6e0);
  // Layered ice translucency gradient
  rect(iceTop, 0, 1, 32, 4, 0xdcf8ff);
  rect(iceTop, 0, 4, 32, 5, 0x8ee2ff);
  rect(iceTop, 0, 9, 32, 10, 0x4abae8);
  rect(iceTop, 0, 19, 32, 8, 0x2d87c9);
  rect(iceTop, 0, 27, 32, 4, 0x1e609e);
  // Faceted internal crystalline planes
  for (let y = 5; y < 28; y++) {
    for (let x = 0; x < 32; x++) {
      const diag = (x + y) % 16;
      if (diag === 4 || diag === 5) setPx(iceTop, x, y, y < 16 ? 0xd9f7ff : 0x7dd4fa);
      else if (diag === 6) setPx(iceTop, x, y, 0x2777ba);
      else if (diag === 12) setPx(iceTop, x, y, 0xb8f0ff);
    }
  }
  // Crisp snow-white frost sparkles on top & crisp dark glacial frame
  rect(iceTop, 0, 0, 32, 1, 0x183f6e);
  rect(iceTop, 0, 1, 32, 1, 0xffffff);
  rect(iceTop, 0, 31, 32, 1, 0x15355e);
  for (const sx of [6, 17, 26]) {
    setPx(iceTop, sx, 3, 0xffffff);
    setPx(iceTop, sx + 1, 4, 0xffffff);
  }
  await save2x(iceTop, path.join(tilesDir, 'ice-top.png'));

  // 8. Shimmering Layered Water Tile (32x32 -> 64x64, bottom blends seamlessly into 0x1652a8!)
  const water = createCanvas(32, 32);
  for (let x = 0; x < 32; x++) {
    const crest = 4 + Math.round(Math.sin((x / 32) * Math.PI * 4) * 1.4);
    setPx(water, x, crest, 0xffffff);
    setPx(water, x, crest + 1, 0xcff5ff);
    setPx(water, x, crest + 2, 0x7cd6ff);
    for (let y = crest + 3; y < 32; y++) {
      let col = y < 12 ? 0x2f94e8 : y < 20 ? 0x2073cc : 0x1652a8;
      if ((y === 11 || y === 17) && (x + y * 3) % 11 < 4) col = y === 11 ? 0x7cd6ff : 0x3b9ae8;
      setPx(water, x, y, col);
    }
  }
  await save2x(water, path.join(tilesDir, 'tile-water.png'));

  // 9. NEW Summer Courtyard Stone Patio & Flowered Lawn Tiles (32x32 -> 64x64)
  const paintCourtyardPavers = (c, startY) => {
    rect(c, 0, startY, 32, 32 - startY, 0x45393d); // warm garden grout
    const rows = [
      { y: startY, h: 7, blocks: [[0, 11, 0x99796a], [12, 10, 0x8a7578], [23, 9, 0xa88267]] },
      { y: startY + 8, h: 7, blocks: [[0, 7, 0x8a7578], [8, 12, 0xa88267], [21, 11, 0x91746b]] },
      { y: startY + 16, h: 8, blocks: [[0, 12, 0xa88267], [13, 10, 0x8a7578], [24, 8, 0x99796a]] },
    ];
    for (const r of rows) {
      if (r.y >= 32) continue;
      for (const [bx, bw, col] of r.blocks) {
        const hh = Math.min(r.h, 32 - r.y);
        rect(c, bx, r.y, bw, hh, col);
        rect(c, bx + 1, r.y, Math.max(1, bw - 2), 1, 0xc9a892);
        rect(c, bx, r.y + hh - 1, bw, 1, 0x634f4d);
        if (bw >= 9 && hh >= 5) setPx(c, bx + 3, r.y + 2, 0xb89680);
      }
    }
  };
  const cTop = createCanvas(32, 32);
  paintCourtyardPavers(cTop, 9);
  rect(cTop, 0, 9, 32, 2, 0x362a2e);
  for (let x = 0; x < 32; x++) {
    const drop = 8 + Math.round(Math.sin(x * 0.65) * 1.4 + Math.cos(x * 1.3) * 0.9);
    setPx(cTop, x, 0, 0x162b18);
    setPx(cTop, x, 1, x % 3 === 0 ? 0xa3f55b : 0x72e043);
    for (let y = 2; y <= drop; y++) {
      let col = y < 4 ? 0x52c736 : y < 7 ? 0x2f9c2e : 0x1d7026;
      if (y === drop) col = 0x162b18;
      setPx(cTop, x, y, col);
    }
  }
  // Tiny blooming pink & golden garden petals dotted along the courtyard grass rim!
  for (const [fx, fy, fcol] of [[5, 3, 0xff70a6], [14, 4, 0xffe45e], [24, 3, 0xd97cff]]) {
    setPx(cTop, fx, fy, fcol);
    setPx(cTop, fx + 1, fy, 0xffffff);
  }
  await save2x(cTop, path.join(tilesDir, 'tile-courtyard-top.png'));

  const cFill = createCanvas(32, 32);
  paintCourtyardPavers(cFill, 0);
  paintCourtyardPavers(cFill, 24);
  await save2x(cFill, path.join(tilesDir, 'tile-courtyard-fill.png'));

  // 10. NEW Twilight Pine Bog Wooden Boardwalk & Mossy Peat Tiles (32x32 -> 64x64)
  const paintBogPeat = (c, startY) => {
    for (let y = startY; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const n = hash2d(x, y);
        let col = 0x2b2436;
        if (n > 0.8) col = 0x453b4f;
        else if (n < 0.2) col = 0x1c1726;
        else if (n > 0.62) col = 0x344736; // mossy bog streaks
        setPx(c, x, y, col);
      }
    }
    // Weathered vertical wooden boardwalk pilings supporting the duckboards
    for (const px of [4, 22]) {
      rect(c, px, startY, 6, 32 - startY, 0x4a342c);
      rect(c, px + 1, startY, 2, 32 - startY, 0x6b4e42);
      rect(c, px + 5, startY, 1, 32 - startY, 0x241818);
    }
  };
  const bTop = createCanvas(32, 32);
  paintBogPeat(bTop, 10);
  // Rustic Estonian bog wooden boardwalk duckboards with nail heads & mossy edges
  rect(bTop, 0, 0, 32, 1, 0x1c1524);
  rect(bTop, 0, 1, 32, 2, 0xa8927c); // moonlit weathered silver-oak plank top
  rect(bTop, 0, 3, 32, 4, 0x7d6554);
  rect(bTop, 0, 7, 32, 2, 0x544038);
  rect(bTop, 0, 9, 32, 1, 0x1c1524);
  // Plank seams & rusty nail heads
  for (let px = 7; px < 32; px += 8) {
    rect(bTop, px, 1, 1, 8, 0x362624);
    setPx(bTop, px - 2, 3, 0x24181c);
    setPx(bTop, px - 2, 6, 0x24181c);
  }
  // Tiny emerald moss tufts clinging to the boardwalk edges
  for (const mx of [2, 13, 25]) {
    rect(bTop, mx, 8, 3, 2, 0x3b7d42);
    setPx(bTop, mx + 1, 8, 0x62b858);
  }
  await save2x(bTop, path.join(tilesDir, 'tile-bog-top.png'));

  const bFill = createCanvas(32, 32);
  paintBogPeat(bFill, 0);
  await save2x(bFill, path.join(tilesDir, 'tile-bog-fill.png'));
}

/**
 * PART 2: Upgrade ALL Props & Projectiles to crisp 16-bit SNES detail!
 */
export async function buildUpgradedPropsAndItems({ OUT_DIR }) {
  const propsDir = path.join(OUT_DIR, 'props');
  const itemsDir = path.join(OUT_DIR, 'items');

  // 1. Checkpoint Doghouse (44x42 -> 88x84): cedar clapboards, shingled roof, golden bone plaque!
  const house = createCanvas(44, 42);
  // Cedar walls with horizontal plank grooves
  rect(house, 8, 18, 28, 22, 0xc48245);
  for (let y = 19; y < 39; y += 3) {
    rect(house, 9, y, 26, 2, 0xde9e5d);
    rect(house, 9, y + 2, 26, 1, 0x995f2e);
  }
  // Corner timber posts & shadow under eaves
  rect(house, 8, 18, 3, 22, 0x995f2e);
  rect(house, 33, 18, 3, 22, 0x854f24);
  rect(house, 9, 18, 26, 2, 0x73421e);
  // Arched dark doorway with warm trim
  rect(house, 15, 25, 14, 15, 0x73421e);
  circle(house, 22, 25, 7, 0x73421e);
  rect(house, 16, 26, 12, 14, 0x1f1314);
  circle(house, 22, 26, 6, 0x1f1314);
  // Tiny golden bone plaque above doorway!
  rect(house, 19, 19, 6, 2, 0xffe066);
  setPx(house, 18, 18, 0xffe066);
  setPx(house, 18, 21, 0xffe066);
  setPx(house, 25, 18, 0xffe066);
  setPx(house, 25, 21, 0xffe066);
  // Pitched shingled terracotta roof with highlight & shadow slopes
  for (let r = 0; r <= 15; r++) {
    const half = Math.round(2 + r * 1.25);
    const y = 3 + r;
    rect(house, 22 - half, y, half * 2, 1, 0xb83028);
    rect(house, 22 - half, y, half, 1, r % 3 === 0 ? 0xe85a47 : 0xcf3d32);
    rect(house, 22, y, half, 1, r % 3 === 0 ? 0xc4352b : 0x94221d);
  }
  // Ridge cap beam
  rect(house, 20, 2, 4, 2, 0xf27d63);
  outline(house, 0x1a121c);
  await save2x(house, path.join(propsDir, 'checkpoint-doghouse.png'));

  // 2. Luxury Plush Goal Dog Bed (56x28 -> 112x56): curved velvet bolster, quilted cushion & bone pillow!
  const bed = createCanvas(56, 28);
  // Outer plush royal-navy bolstered rim
  ellipse(bed, 28, 17, 25, 9, 0x20426e);
  ellipse(bed, 28, 15, 24, 8, 0x326296);
  ellipse(bed, 28, 12.5, 22, 5.5, 0x4d82ba);
  // Recessed warm gold-trimmed inner velvet cushion
  ellipse(bed, 28, 15, 19, 5.5, 0xd49a35);
  ellipse(bed, 28, 15.5, 17, 4.5, 0xb83038);
  ellipse(bed, 28, 14.5, 14, 3, 0xd9484e);
  // Cozy folded cream fleece blanket & cute bone pillow on top!
  rect(bed, 17, 7, 22, 7, 0xf2e3c6);
  rect(bed, 18, 8, 20, 2, 0xffffff);
  rect(bed, 17, 13, 22, 2, 0xc7b290);
  // Subtle embroidered gold bone icon on blanket
  rect(bed, 25, 10, 6, 2, 0xe8a835);
  setPx(bed, 24, 9, 0xe8a835);
  setPx(bed, 24, 12, 0xe8a835);
  setPx(bed, 31, 9, 0xe8a835);
  setPx(bed, 31, 12, 0xe8a835);
  outline(bed, 0x161224);
  await save2x(bed, path.join(propsDir, 'goal-bed.png'));

  // 3. Weathered Wooden Warning Sign (42x34 -> 84x68)
  const sign = createCanvas(42, 34);
  // Grained timber post
  rect(sign, 18, 19, 6, 14, 0x6b3e22);
  rect(sign, 19, 19, 2, 14, 0x995e36);
  rect(sign, 22, 19, 2, 14, 0x4d2a16);
  // Beveled red warning board with warm cream face & corner bolts
  rect(sign, 2, 2, 38, 19, 0xa82422);
  rect(sign, 3, 3, 36, 17, 0xd93b32);
  rect(sign, 3, 3, 36, 2, 0xf2685a);
  rect(sign, 5, 5, 32, 13, 0xf7eee0);
  rect(sign, 5, 16, 32, 2, 0xd9cab2);
  for (const [bx, by] of [[6, 6], [35, 6], [6, 16], [35, 16]]) {
    setPx(sign, bx, by, 0x7a6a58);
  }
  outline(sign, 0x1a121c);
  await save2x(sign, path.join(propsDir, 'danger-sign.png'));

  // 4. Lush Decorated Christmas Spruce Tree Prop (48x70 -> 96x140)
  const tree = createCanvas(48, 70);
  // Shaded bark trunk + snowy base mound
  ellipse(tree, 24, 67, 13, 3, 0xb8daf5);
  ellipse(tree, 24, 66, 10, 2, 0xf0f9ff);
  rect(tree, 20, 54, 8, 13, 0x5c341d);
  rect(tree, 21, 54, 3, 13, 0x824c2b);
  rect(tree, 25, 54, 3, 13, 0x3b1f10);
  // 5 richly sculpted snow-draped evergreen bough tiers
  const tiers = [
    [24, 11, 9, 13],
    [24, 20, 13, 14],
    [24, 30, 16, 15],
    [24, 41, 20, 16],
  ];
  for (let t = tiers.length - 1; t >= 0; t--) {
    const [cx, topY, halfW, h] = tiers[t];
    for (let r = 0; r < h; r++) {
      const span = Math.max(2, Math.round(1 + (r / (h - 1)) * halfW));
      const y = topY + r;
      for (let dx = -span; dx <= span; dx++) {
        let col = dx < -2 ? 0x267549 : dx > 4 ? 0x12402b : 0x1a5939;
        if (r === h - 1 && (dx + t) % 2 === 0) col = 0x0d2b1f;
        // Organic pillowy snow resting on upper boughs
        const snowLine = 3 + Math.round(Math.sin(dx * 0.5 + t) * 1.1);
        if (r < snowLine) {
          col = r === 0 ? 0xffffff : dx > 2 ? 0xa3c8eb : 0xdcf0ff;
        } else if (r === snowLine) {
          col = 0x6f9ec9;
        }
        setPx(tree, cx + dx, y, col);
      }
    }
  }
  // Golden tinsel garland swags draped across tiers
  for (const [gy, gw] of [[28, 9], [39, 13], [51, 16]]) {
    for (let dx = -gw; dx <= gw; dx++) {
      const sag = Math.round(Math.cos((dx / gw) * Math.PI * 0.5) * 3);
      setPx(tree, 24 + dx, gy + sag, dx % 2 === 0 ? 0xffe478 : 0xd99e2b);
    }
  }
  // Crisp 5-point shining golden star topper
  circle(tree, 24, 8, 4.5, 0xffe869, 95);
  rect(tree, 23, 4, 2, 8, 0xffd84d);
  rect(tree, 20, 7, 8, 2, 0xffd84d);
  rect(tree, 22, 6, 4, 4, 0xfff5b8);
  setPx(tree, 23, 7, 0xffffff);
  // Shaded glowing baubles
  for (const [ox, oy, cMain, cDark] of [
    [21, 22, 0xff3b5c, 0xa81632], [28, 24, 0xffd84d, 0xb88116],
    [16, 34, 0x68f4ff, 0x1c7fa8], [25, 36, 0xff3b5c, 0xa81632], [32, 35, 0xffd84d, 0xb88116],
    [13, 48, 0xffd84d, 0xb88116], [22, 50, 0x68f4ff, 0x1c7fa8], [33, 47, 0xff3b5c, 0xa81632],
  ]) {
    circle(tree, ox, oy, 2.1, cDark);
    circle(tree, ox - 0.3, oy - 0.3, 1.5, cMain);
    setPx(tree, ox - 1, oy - 1, 0xffffff);
  }
  outline(tree, 0x0e2124);
  await save2x(tree, path.join(propsDir, 'christmas-tree.png'));

  // 5. Snow-Capped Fairy-Lit Wooden Fence (64x32 -> 128x64)
  const fence = createCanvas(64, 32);
  rect(fence, 1, 13, 62, 3, 0x6b4125);
  rect(fence, 1, 13, 62, 1, 0x8f5b37);
  rect(fence, 1, 24, 62, 3, 0x5c361d);
  rect(fence, 1, 24, 62, 1, 0x804e2d);
  for (let x = 3; x < 60; x += 9) {
    rect(fence, x, 6, 6, 25, 0x8c5936);
    rect(fence, x, 6, 2, 25, 0xad7147);
    rect(fence, x + 4, 6, 2, 25, 0x5c361d);
    // Pillowy snow cap on top of each picket
    rect(fence, x - 1, 4, 8, 3, 0xc7e4fa);
    rect(fence, x, 3, 6, 2, 0xffffff);
    setPx(fence, x + 5, 6, 0x80a8d1);
  }
  const lightCols = [0xffe869, 0xff4d6d, 0x56f09f, 0x68f4ff];
  for (let x = 2; x < 62; x++) {
    const wy = Math.round(10 + Math.sin(((x - 2) / 15) * Math.PI) * 3.5);
    setPx(fence, x, wy, 0x1c2538);
    if (x % 8 === 4) {
      const col = lightCols[Math.floor(x / 8) % lightCols.length];
      circle(fence, x, wy + 2, 2.5, col, 90);
      circle(fence, x, wy + 2, 1.3, col, 255);
      setPx(fence, x, wy + 1, 0xffffff);
    }
  }
  outline(fence, 0x1b141a);
  await save2x(fence, path.join(propsDir, 'fairy-fence.png'));

  // 6. Sculpted Pillowy Snowbank Spring Cushion (42x24 -> 84x48)
  const snowSpring = createCanvas(42, 24);
  ellipse(snowSpring, 21, 18, 19, 5.5, 0x5d89bd);
  ellipse(snowSpring, 21, 15.5, 18, 6.5, 0xa8d2f5);
  ellipse(snowSpring, 21, 13, 16, 5.5, 0xdcf4ff);
  ellipse(snowSpring, 21, 10.5, 12, 3.8, 0xffffff);
  // Glowing frosted cyan upward bounce double-chevron
  line(snowSpring, 15, 15, 21, 9, 0x1d7ed4, 2);
  line(snowSpring, 21, 9, 27, 15, 0x1d7ed4, 2);
  line(snowSpring, 16, 14, 21, 9, 0x68e8ff, 1);
  line(snowSpring, 21, 9, 26, 14, 0x68e8ff, 1);
  setPx(snowSpring, 11, 12, 0xffffff);
  setPx(snowSpring, 31, 12, 0xffffff);
  outline(snowSpring, 0x193159);
  await save2x(snowSpring, path.join(propsDir, 'snowbank-spring.png'));

  // 7. Destructible Festive Gift/Snow Crate (32x32 -> 64x64)
  const crate = createCanvas(32, 32);
  rect(crate, 2, 2, 28, 28, 0x7a4624);
  rect(crate, 4, 4, 24, 24, 0xab6938);
  // Wood plank grain inside crate
  for (let y = 7; y < 27; y += 5) {
    rect(crate, 4, y, 24, 1, 0x874e28);
  }
  // Beveled outer frame & brass corner brackets
  rect(crate, 2, 2, 28, 2, 0xc7814a);
  rect(crate, 2, 28, 28, 2, 0x542e16);
  for (const [cx, cy] of [[3, 3], [26, 3], [3, 26], [26, 26]]) {
    rect(crate, cx, cy, 3, 3, 0x454f6b);
    setPx(crate, cx + 1, cy + 1, 0x99aacc);
  }
  // Festive crimson satin ribbon & bow
  rect(crate, 13, 3, 6, 26, 0xa81c2e);
  rect(crate, 14, 3, 4, 26, 0xe03448);
  rect(crate, 15, 3, 1, 26, 0xff8a96);
  rect(crate, 3, 13, 26, 6, 0xa81c2e);
  rect(crate, 3, 14, 26, 4, 0xe03448);
  rect(crate, 3, 15, 26, 1, 0xff8a96);
  // Snow frosting cap across top + subtle diagonal crack lines
  rect(crate, 2, 2, 28, 4, 0xdcf0ff);
  rect(crate, 3, 2, 26, 2, 0xffffff);
  line(crate, 6, 7, 11, 12, 0x3b1f10, 1);
  line(crate, 25, 24, 20, 19, 0x3b1f10, 1);
  outline(crate, 0x1a1426);
  await save2x(crate, path.join(propsDir, 'snow-crate.png'));

  // 8. Shaded Wildflower (18x14 -> 36x28), Acorn (14x14 -> 28x28), & Yarn Ball (18x18 -> 36x36)
  const flower = createCanvas(18, 14);
  rect(flower, 8, 6, 2, 7, 0x268532);
  rect(flower, 6, 9, 2, 2, 0x3eb346);
  rect(flower, 10, 10, 2, 2, 0x3eb346);
  for (const [px, py] of [[9, 3], [6, 5], [12, 5], [7, 7], [11, 7]]) {
    circle(flower, px, py, 1.8, 0xf25c82);
    setPx(flower, px, py - 1, 0xffa6be);
  }
  circle(flower, 9, 5, 1.6, 0xffe45c);
  setPx(flower, 8, 4, 0xffffff);
  outline(flower, 0x162417);
  await save2x(flower, path.join(propsDir, 'wildflower.png'));

  const acorn = createCanvas(14, 14);
  ellipse(acorn, 7, 8.5, 4, 4.2, 0x9c5726);
  ellipse(acorn, 6.2, 8, 2.8, 3, 0xc97b3c);
  setPx(acorn, 5, 7, 0xf2ba72);
  ellipse(acorn, 7, 4.5, 4.8, 2.2, 0x5c3016);
  for (let x = 3; x <= 10; x += 2) setPx(acorn, x, 4, 0x804724);
  rect(acorn, 6, 1, 2, 2, 0x45220e);
  outline(acorn, 0x1f1108);
  await save2x(acorn, path.join(itemsDir, 'acorn.png'));

  const yarn = createCanvas(18, 18);
  circle(yarn, 9, 9, 6.8, 0xb82553);
  circle(yarn, 8.5, 8.5, 5.8, 0xe84878);
  circle(yarn, 7.5, 7.5, 3.8, 0xff7da6);
  // Curved wound yarn strand grooves
  line(yarn, 4, 6, 13, 5, 0x9c1b44, 1);
  line(yarn, 3, 10, 14, 9, 0x9c1b44, 1);
  line(yarn, 5, 13, 13, 12, 0x9c1b44, 1);
  line(yarn, 5, 5, 12, 13, 0xffa8c4, 1);
  outline(yarn, 0x240c18);
  await save2x(yarn, path.join(itemsDir, 'yarn-ball.png'));

  // 9. NEW Summer Courtyard Blue Backyard Trampoline (56x22 -> 112x44) — matches card-courtyard.png!
  const tramp = createCanvas(56, 22);
  // Steel frame legs
  for (const lx of [8, 26, 44]) {
    rect(tramp, lx, 12, 3, 9, 0x6b7a94);
    rect(tramp, lx + 1, 12, 1, 9, 0xb8c8e0);
    rect(tramp, lx - 1, 19, 5, 2, 0x3b475e);
  }
  // Curved royal-blue padded safety rim
  ellipse(tramp, 28, 11, 25, 5.5, 0x1659a8);
  ellipse(tramp, 28, 9.5, 24.5, 5, 0x2682e8);
  ellipse(tramp, 28, 8.5, 23, 3.8, 0x54b4ff);
  // Taut dark-indigo bounce mat in center + crisp cyan upward super-bounce chevron!
  ellipse(tramp, 28, 9, 18, 3, 0x1a223b);
  ellipse(tramp, 28, 8.5, 15, 2.2, 0x283459);
  line(tramp, 23, 10, 28, 6.5, 0x68f4ff, 1.4);
  line(tramp, 28, 6.5, 33, 10, 0x68f4ff, 1.4);
  setPx(tramp, 28, 6, 0xffffff);
  outline(tramp, 0x101829);
  await save2x(tramp, path.join(propsDir, 'trampoline.png'));

  // 10. NEW Twilight Pine Bog Wild Blueberry Bush (36x26 -> 72x52) — matches card-nordic-bog.png!
  const bush = createCanvas(36, 26);
  circle(bush, 11, 17, 7, 0x16422c);
  circle(bush, 25, 17, 7, 0x16422c);
  circle(bush, 18, 13, 9, 0x1f5c3a);
  circle(bush, 12, 15, 5.5, 0x2a7846);
  circle(bush, 24, 15, 5.5, 0x246b3e);
  circle(bush, 18, 11, 6, 0x389452);
  // Glowing cerulean Estonian wild blueberries!
  for (const [bx, by] of [[10, 16], [15, 11], [21, 10], [26, 15], [18, 17], [13, 20], [23, 19]]) {
    circle(bush, bx, by, 1.8, 0x1648a8);
    circle(bush, bx - 0.3, by - 0.3, 1.2, 0x3b9eff);
    setPx(bush, bx - 1, by - 1, 0xc9f4ff);
  }
  outline(bush, 0x0e1f1c);
  await save2x(bush, path.join(propsDir, 'blueberry-bush.png'));

  // 11. NEW Glowing Twilight Firefly Particle (10x10 -> 20x20)
  const firefly = createCanvas(10, 10);
  circle(firefly, 5, 5, 4.2, 0x7cff5c, 90);
  circle(firefly, 5, 5, 2.5, 0xc4ff6b, 200);
  circle(firefly, 5, 5, 1.3, 0xffffff, 255);
  await save2x(firefly, path.join(OUT_DIR, 'particles', 'firefly.png'));
}

/**
 * PART 3: Upgrade ALL 6 Tier-B Bosses, Enemies & NPCs to Tier-A 16-bit SNES pixel craft!
 */
export async function buildUpgradedSpritesAndBosses({ OUT_DIR }) {
  const spritesDir = path.join(OUT_DIR, 'sprites');

  // --- 1. MEGA ROBO-VAC BOSS (136x84 static + 4-frame animated sheet) ---
  // Forged directly from the gorgeous 3D-shaded enemy-robovac.png + armored boss plates & crimson siren dome!
  const miniRobo = await sharp(path.join(spritesDir, 'enemy-robovac.png'))
    .resize(124, 72, { kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const buildMegaRoboFrame = (f) => {
    const W = 136;
    const H = 84;
    const buf = Buffer.alloc(W * H * 4, 0);

    // Place scaled 3D metallic chassis onto lower-center of 136x84 canvas with darker gunmetal armor tint
    const offX = 6;
    const offY = 12 + (f % 2 === 0 ? 0 : 1);
    for (let y = 0; y < miniRobo.info.height; y++) {
      for (let x = 0; x < miniRobo.info.width; x++) {
        const si = (y * miniRobo.info.width + x) * 4;
        const a = miniRobo.data[si + 3];
        if (a < 100) continue;
        const dx = x + offX;
        const dy = y + offY;
        if (dx < 0 || dy < 0 || dx >= W || dy >= H) continue;
        const di = (dy * W + dx) * 4;
        // Slightly deepen into menacing titanium-gunmetal boss armor while preserving crisp 3D shading!
        buf[di] = Math.round(miniRobo.data[si] * 0.84);
        buf[di + 1] = Math.round(miniRobo.data[si + 1] * 0.86);
        buf[di + 2] = Math.min(255, Math.round(miniRobo.data[si + 2] * 0.96));
        buf[di + 3] = 255;
      }
    }

    const c = { w: W, h: H, data: buf };
    const bob = f % 2 === 0 ? 0 : 1;

    // Armored gold-trimmed side bumper guards (left & right flanks)
    for (const bx of [4, 122]) {
      rect(c, bx, 46 + bob, 10, 22, 0x161a29);
      rect(c, bx + 2, 48 + bob, 6, 18, 0x455070);
      rect(c, bx + 2, 50 + bob, 6, 4, 0xf2b938); // gold hazard trim
      rect(c, bx + 2, 58 + bob, 6, 4, 0xf2b938);
    }

    // Menacing dual recessed crimson laser-scanner eyes across the front bumper!
    rect(c, 28, 52 + bob, 80, 14, 0x141824);
    rect(c, 30, 54 + bob, 76, 10, 0x23293d);
    const eyeShift = [-4, 0, 4, 0][f];
    for (const ex of [38, 76]) {
      rect(c, ex, 55 + bob, 22, 8, 0x0f121c);
      rect(c, ex + 2, 57 + bob, 18, 4, 0xd91c36);
      rect(c, ex + 5 + eyeShift, 57 + bob, 8, 4, 0xff5c72);
      rect(c, ex + 7 + eyeShift, 58 + bob, 4, 2, 0xffe0e6);
    }

    // 3D-Shaded Glowing Red Emergency Siren Beacon Dome mounted atop Mega Robo-Vac!
    const sx = 68;
    const sy = 16 + bob;
    // Metallic siren collar base
    ellipse(c, sx, sy + 8, 20, 6, 0x141826);
    ellipse(c, sx, sy + 7, 18, 5, 0x5c698c);
    ellipse(c, sx, sy + 6, 15, 3, 0x9aa9cf);
    // Curved crimson glass beacon dome
    ellipse(c, sx, sy + 2, 15, 11, 0x171426);
    ellipse(c, sx, sy + 2, 13, 9.5, f % 2 === 0 ? 0xe6223e : 0xff3b58);
    ellipse(c, sx - 2, sy, 9, 6, f % 2 === 0 ? 0xff6b80 : 0xff9ea8);
    ellipse(c, sx - 4, sy - 2, 4, 2.5, 0xffffff); // crisp glass shine
    if (f === 1 || f === 3) {
      // Siren flash cross glint
      rect(c, sx - 1, sy - 11, 2, 6, 0xffd6dc);
      rect(c, sx - 19, sy + 1, 6, 2, 0xffd6dc);
      rect(c, sx + 14, sy + 1, 6, 2, 0xffd6dc);
    }

    // Animated twin gold floor sweeper brushes spinning along the bottom
    const bShift = [-6, 0, 6, 0][f];
    for (const wx of [26 + bShift, 110 - bShift]) {
      ellipse(c, wx, 78, 11, 4.5, 0x141826);
      ellipse(c, wx, 78, 8.5, 3, 0xd99b26);
      ellipse(c, wx, 77, 5, 1.8, 0xffe878);
    }

    return c.data;
  };

  const megaFrames = [0, 1, 2, 3].map(buildMegaRoboFrame);
  await sharp(megaFrames[0], { raw: { width: 136, height: 84, channels: 4 } })
    .png()
    .toFile(path.join(spritesDir, 'boss-robovac.png'));
  await saveRawStrip(megaFrames, 136, 84, path.join(spritesDir, 'boss-robovac-sheet.png'));

  // --- 2. KING FROSTY-BUMP SNOWMAN BOSS (4 x 72x84 -> 4 x 144x168) ---
  // Rich 5-tone 16-bit SNES shaded grumpy snowman matching card-winter-christmas.png!
  const paintShadedSnowball = (c, cx, cy, rx, ry) => {
    for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++) {
      for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
        // Organic lumpy hand-packed snow contour
        const ang = Math.atan2(y - cy, x - cx);
        const lump = 1 + Math.sin(ang * 5) * 0.045 + Math.cos(ang * 3 + 1) * 0.03;
        const nx = (x - cx) / (rx * lump);
        const ny = (y - cy) / (ry * lump);
        const d = nx * nx + ny * ny;
        if (d > 1) continue;
        // Directional 5-tone light from upper-left (-0.55, -0.65)
        const light = -nx * 0.55 - ny * 0.65;
        let col = 0xc2e2fa;
        if (d > 0.85 && light < -0.15) col = 0x5d88bf; // cool blue rim occlusion
        else if (light > 0.45) col = 0xffffff;
        else if (light > 0.12) col = 0xe8f5ff;
        else if (light > -0.25) col = 0xb5d6f5;
        else col = 0x7ba6d6;
        // Subtle pixel snow grain dither
        if ((x + y) % 5 === 0 && light > -0.1 && light < 0.35) col = 0xdcf0ff;
        setPx(c, x, y, col);
      }
    }
  };

  const bossFrames = [];
  for (let f = 0; f < 4; f++) {
    const c = createCanvas(72, 84);
    const hop = [0, -3, -1, 1][f];
    const swing = [0, -3, 0, 3][f];
    const cx = 36;

    // 3 sculpted snow tiers with rich cool-blue shading
    paintShadedSnowball(c, cx, 64 + Math.min(0, hop), 18.5, 16);
    const midY = 44 + hop;
    paintShadedSnowball(c, cx, midY, 13.5, 12.5);
    const headY = 26 + hop;
    paintShadedSnowball(c, cx, headY, 10.5, 9.8);

    // Faceted glossy coal buttons on torso
    for (const by of [midY - 1, midY + 5, midY + 11]) {
      circle(c, cx - 2, by, 2, 0x161c30);
      setPx(c, cx - 3, by - 1, 0x6b7aa3);
    }

    // Lush shaded crimson-and-gold knit winter scarf with fluttering fringed tail!
    rect(c, cx - 11, midY - 11, 22, 5, 0x8c1628);
    rect(c, cx - 11, midY - 10, 22, 3, 0xd4263d);
    rect(c, cx - 10, midY - 9, 20, 1, 0xffd84d);
    for (let sx = cx - 9; sx <= cx + 8; sx += 4) {
      rect(c, sx, midY - 10, 2, 3, 0xf2b938);
    }
    // Fluttering scarf tail on right
    const tailY = midY - 10 + (f % 2);
    rect(c, cx + 9, tailY, 9, 4, 0xa81c30);
    rect(c, cx + 10, tailY + 1, 7, 2, 0xe83b4f);
    rect(c, cx + 12, tailY + 1, 2, 2, 0xffd84d);
    rect(c, cx + 16, tailY + 2, 4, 3, 0xd4263d);
    setPx(c, cx + 20, tailY + 2, 0xffd84d);
    setPx(c, cx + 20, tailY + 4, 0xffd84d);

    // Gleaming tilted silk black top hat with crimson ribbon & holly sprig!
    const hatY = headY - 10;
    ellipse(c, cx, hatY + 1, 14, 2.5, 0x141928);
    ellipse(c, cx, hatY, 13, 1.8, 0x2a334d);
    rect(c, cx - 9, hatY - 11, 18, 11, 0x1b2236);
    rect(c, cx - 7, hatY - 11, 4, 11, 0x3b486b); // silk top-hat specular sheen!
    rect(c, cx - 6, hatY - 11, 1, 10, 0x62739e);
    rect(c, cx - 9, hatY - 11, 18, 2, 0x2f3a59);
    // Crimson satin hatband + holly leaves & twin berries
    rect(c, cx - 9, hatY - 3, 18, 3, 0xb82236);
    rect(c, cx - 8, hatY - 2, 16, 1, 0xf24e62);
    circle(c, cx + 6, hatY - 2, 2.2, 0x1d6b3b);
    circle(c, cx + 9, hatY - 3, 1.8, 0x2e8f4e);
    circle(c, cx + 7, hatY - 2, 1.2, 0xff3b5c);
    setPx(c, cx + 7, hatY - 3, 0xffffff);

    // Fierce expressive coal eyes, furrowed scowling eyebrows & ridged 3D carrot nose (facing LEFT!)
    circle(c, cx - 5, headY - 2, 1.8, 0x121829);
    circle(c, cx + 1, headY - 2, 1.8, 0x121829);
    setPx(c, cx - 6, headY - 3, 0xffffff);
    setPx(c, cx, headY - 3, 0xffffff);
    line(c, cx - 8, headY - 6, cx - 3, headY - 4, 0x141b30, 1.8);
    line(c, cx + 4, headY - 6, cx - 1, headY - 4, 0x141b30, 1.8);
    // 3D-shaded orange carrot nose pointing left
    for (let dx = 0; dx <= 10; dx++) {
      const thick = Math.max(1, Math.round(3 - dx * 0.25));
      rect(c, cx - 3 - dx, headY + 1, 1, thick, dx % 3 === 0 ? 0xc44812 : 0xf06d1d);
      setPx(c, cx - 3 - dx, headY + 1, 0xffab4a);
    }
    // Grumpy arched coal frown
    for (const [mx, my] of [[-6, 6], [-4, 5], [-2, 5], [0, 5], [2, 6]]) {
      circle(c, cx + mx, headY + my, 0.9, 0x141b30);
    }

    // Gnarled shaded oak branch arms
    line(c, cx - 12, midY - 1, 13, midY - 6 + swing, 0x452614, 3);
    line(c, cx - 12, midY - 2, 13, midY - 7 + swing, 0x7a4726, 1.4);
    line(c, cx + 12, midY - 1, cx + 24, midY - 11 - swing, 0x452614, 3);
    line(c, cx + 12, midY - 2, cx + 24, midY - 12 - swing, 0x7a4726, 1.4);
    line(c, cx + 21, midY - 9 - swing, cx + 27, midY - 14 - swing, 0x5c341d, 1.8);
    line(c, cx + 21, midY - 9 - swing, cx + 27, midY - 6 - swing, 0x5c341d, 1.8);

    // Glossy 3D-shaded Giant Peppermint Candy-Cane Scepter on left!
    for (let y = 26 + swing; y <= 78; y++) {
      const isRed = Math.floor((y + f) / 4) % 2 === 0;
      rect(c, 9, y, 5, 1, isRed ? 0xc41a34 : 0xc2d8eb);
      rect(c, 10, y, 3, 1, isRed ? 0xff3b5c : 0xffffff);
      setPx(c, 10, y, isRed ? 0xff9ea8 : 0xffffff);
    }
    for (const [hx, hy] of [[11, 24], [13, 22], [16, 22], [18, 24], [18, 27]]) {
      const isRed = (hx + hy + f) % 2 === 0;
      circle(c, hx, hy + swing, 2.2, isRed ? 0xe02844 : 0xf2f9ff);
      setPx(c, hx - 1, hy + swing - 1, 0xffffff);
    }

    outline(c, 0x14223d);
    bossFrames.push(c);
  }
  await saveStrip2x(bossFrames, path.join(spritesDir, 'boss-snowman-sheet.png'));

  // --- 3. FROST-SPIKY ICE SHROOM (4 x 76x84) ---
  // Tier-A mushroom body with glacial sapphire-shaded cap + faceted crystalline ice spikes!
  const mushBuf = await sharp(path.join(spritesDir, 'enemy-mushroom.png'))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const mw = mushBuf.info.width;
  const mh = mushBuf.info.height;
  const frostBase = Buffer.alloc(76 * 84 * 4, 0);
  const mOffX = Math.floor((76 - mw) / 2);
  const mOffY = 84 - mh;
  for (let y = 0; y < mh; y++) {
    for (let x = 0; x < mw; x++) {
      const si = (y * mw + x) * 4;
      const a = mushBuf.data[si + 3];
      if (a < 20) continue;
      let r = mushBuf.data[si];
      let g = mushBuf.data[si + 1];
      let b = mushBuf.data[si + 2];
      // Transform warm red cap into rich multi-tone glacial ice-blue (preserving all 16-bit shading!)
      if (r > b + 30 && r > 80 && y < mh * 0.57) {
        const lum = r * 0.55 + g * 0.3 + b * 0.15;
        r = Math.min(255, Math.round(lum * 0.28 + 26));
        g = Math.min(255, Math.round(lum * 0.85 + 48));
        b = Math.min(255, Math.round(lum * 1.18 + 78));
      }
      const di = ((y + mOffY) * 76 + (x + mOffX)) * 4;
      frostBase[di] = r;
      frostBase[di + 1] = g;
      frostBase[di + 2] = b;
      frostBase[di + 3] = a;
    }
  }
  const fc = { w: 76, h: 84, data: frostBase };
  // Sculpt 3 faceted translucent glacial crystal spikes seamlessly rooted into the frosted cap
  const drawFacetedCrystal = (cx, baseY, tipY, halfW) => {
    for (let y = tipY; y <= baseY; y++) {
      const t = (y - tipY) / Math.max(1, baseY - tipY);
      const span = Math.max(1, Math.round(t * halfW));
      const midRidge = Math.round(cx - span * 0.15);
      for (let x = cx - span; x <= cx + span; x++) {
        let col;
        if (x === cx - span || x === cx + span || y === tipY) {
          col = 0x132c54; // crisp 1px dark ice outline
        } else if (x < midRidge) {
          col = t < 0.45 ? 0xffffff : 0xc4f5ff; // bright lit crystal facet
        } else if (x === midRidge) {
          col = 0xe8fbff; // central specular crystal ridge
        } else {
          col = x > cx + span * 0.45 ? 0x1e609e : 0x45b6eb; // deep azure shadow facet
        }
        setPx(fc, x, y, col);
      }
    }
  };
  drawFacetedCrystal(22, 28, 9, 6.5);
  drawFacetedCrystal(38, 24, 3, 8);
  drawFacetedCrystal(54, 28, 9, 6.5);

  const frostFrames = [];
  for (let f = 0; f < 4; f++) {
    const dst = Buffer.alloc(76 * 84 * 4, 0);
    const bodyBounce = [0, -3, 0, -3][f];
    const tilt = [0, 0.05, 0, -0.05][f];
    for (let dy = 0; dy < 84; dy++) {
      for (let dx = 0; dx < 76; dx++) {
        const footMask = smoothstep(84 * 0.78, 84 * 0.88, dy);
        const isLeftFoot = dx < 38;
        const stepY = footMask * (isLeftFoot ? [0, -5, 0, 2][f] : [0, 2, 0, -5][f]);
        const cy = 84 * 0.65;
        const rx = dx - 38;
        const ry = dy - cy;
        const sx = Math.round(38 + rx - ry * tilt);
        const sy = Math.round(cy + ry - bodyBounce - stepY);
        if (sx < 0 || sy < 0 || sx >= 76 || sy >= 84) continue;
        const si = (sy * 76 + sx) * 4;
        if (frostBase[si + 3] < 20) continue;
        const di = (dy * 76 + dx) * 4;
        dst[di] = frostBase[si];
        dst[di + 1] = frostBase[si + 1];
        dst[di + 2] = frostBase[si + 2];
        dst[di + 3] = frostBase[si + 3];
      }
    }
    frostFrames.push(dst);
  }
  await saveRawStrip(frostFrames, 76, 84, path.join(spritesDir, 'enemy-frost-shroom-sheet.png'));

  // --- 4. ROLLING SNOWBALL GREMLIN (4 x 32x32 -> 4 x 64x64) ---
  const snowFrames = [];
  for (let f = 0; f < 4; f++) {
    const c = createCanvas(32, 32);
    const bounce = [0, -1, 0, -1][f];
    const cy = 17 + bounce;
    paintShadedSnowball(c, 16, cy, 11.5, 11.2);
    // Rotating packed snow ridges & ice crystal glints orbiting around ball
    const angle = (f * Math.PI) / 2;
    for (let k = 0; k < 5; k++) {
      const a = angle + (k * Math.PI * 2) / 5;
      const sx = Math.round(16 + Math.cos(a) * 8);
      const sy = Math.round(cy + Math.sin(a) * 8);
      setPx(c, sx, sy, k % 2 === 0 ? 0x6ea0d4 : 0xffffff);
      setPx(c, sx + 1, sy, 0x99c7eb);
    }
    // Expressive angry shaded eyes & furrowed coal eyebrows facing LEFT!
    circle(c, 11, cy - 2, 1.8, 0x141b36);
    circle(c, 18, cy - 2, 1.8, 0x141b36);
    setPx(c, 10, cy - 3, 0xffffff);
    setPx(c, 17, cy - 3, 0xffffff);
    line(c, 8, cy - 6, 13, cy - 4, 0x141b36, 1.5);
    line(c, 21, cy - 6, 16, cy - 4, 0x141b36, 1.5);
    // Tiny ridged 3D carrot snout
    rect(c, 10, cy, 5, 2, 0xe86117);
    rect(c, 10, cy, 4, 1, 0xffa645);
    setPx(c, 9, cy + 1, 0xff7b29);
    // Mischievous grumpy coal frown
    line(c, 10, cy + 5, 14, cy + 4, 0x141b36, 1.2);
    line(c, 14, cy + 4, 18, cy + 5, 0x141b36, 1.2);
    outline(c, 0x152542);
    snowFrames.push(c);
  }
  await saveStrip2x(snowFrames, path.join(spritesDir, 'enemy-snowball-sheet.png'));

  // --- 5. FRIENDLY WINTER HUSKY PUPPY (4 x 92x80) ---
  // True high-contrast Siberian Husky charcoal-silver markings, snow-white belly/muzzle, ice-blue eyes & 3D festive collar!
  const dogBuf = await sharp(path.join(spritesDir, 'npc-dog.png'))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const dw = dogBuf.info.width;
  const dh = dogBuf.info.height;
  const huskyBase = Buffer.alloc(92 * 80 * 4, 0);
  const dOffX = Math.floor((92 - dw) / 2);
  const dOffY = 80 - dh;
  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const si = (y * dw + x) * 4;
      const a = dogBuf.data[si + 3];
      if (a < 20) continue;
      let r = dogBuf.data[si];
      let g = dogBuf.data[si + 1];
      let b = dogBuf.data[si + 2];
      const isWarmGolden = r > b + 16 && r > 65;
      if (isWarmGolden) {
        const lum = r * 0.35 + g * 0.5 + b * 0.15;
        // Classic Siberian Husky contrast: snow-white lower face/chest/belly/paws vs rich slate-charcoal saddle/ears/tail-top
        const isWhiteRegion =
          y > dh * 0.58 ||
          (x < dw * 0.36 && y > dh * 0.32) ||
          (x > dw * 0.64 && y > dh * 0.38);
        if (isWhiteRegion) {
          const wv = Math.min(255, Math.round(lum * 0.55 + 132));
          r = wv;
          g = Math.min(255, wv + 3);
          b = Math.min(255, wv + 10);
        } else {
          // Rich cool Siberian silver-charcoal dorsal fur
          r = Math.max(38, Math.round(lum * 0.44));
          g = Math.max(46, Math.round(lum * 0.52));
          b = Math.max(62, Math.round(lum * 0.68));
        }
      }
      const di = ((y + dOffY) * 92 + (x + dOffX)) * 4;
      huskyBase[di] = r;
      huskyBase[di + 1] = g;
      huskyBase[di + 2] = b;
      huskyBase[di + 3] = a;
    }
  }
  const huskyFrames = [];
  for (let f = 0; f < 4; f++) {
    const dst = Buffer.alloc(92 * 80 * 4, 0);
    const phase = (f * Math.PI) / 2;
    const bob = [0, -2, -1, 0][f];
    for (let dy = 0; dy < 80; dy++) {
      for (let dx = 0; dx < 92; dx++) {
        const tailMask = smoothstep(92 * 0.62, 92 * 0.76, dx) * (1 - smoothstep(80 * 0.62, 80 * 0.82, dy));
        const headMask = (1 - smoothstep(92 * 0.36, 92 * 0.52, dx)) * (1 - smoothstep(80 * 0.52, 80 * 0.72, dy));
        const wagX = tailMask * Math.sin(phase) * 5.2;
        const wagY = tailMask * Math.cos(phase) * 3.0;
        const bobY = headMask * bob;
        const sx = Math.round(dx - wagX);
        const sy = Math.round(dy - wagY - bobY);
        if (sx < 0 || sy < 0 || sx >= 92 || sy >= 80) continue;
        const si = (sy * 92 + sx) * 4;
        if (huskyBase[si + 3] < 20) continue;
        const di = (dy * 92 + dx) * 4;
        dst[di] = huskyBase[si];
        dst[di + 1] = huskyBase[si + 1];
        dst[di + 2] = huskyBase[si + 2];
        dst[di + 3] = huskyBase[si + 3];
      }
    }
    const hc = { w: 92, h: 80, data: dst };
    // Contoured 3D-shaded festive crimson leather collar + gleaming golden jingle bell!
    for (let x = 25; x <= 44; x++) {
      const curve = Math.round(Math.sin(((x - 25) / 19) * Math.PI) * 2.5);
      const cy = 41 + bob + curve;
      for (let dy = 0; dy <= 5; dy++) {
        const off = ((cy + dy) * 92 + x) * 4;
        if (dst[off + 3] < 120) continue;
        const col = dy === 0 || dy === 5 ? 0x24101c : dy === 1 ? 0xff6b80 : dy <= 3 ? 0xd9253e : 0x8c1426;
        setPx(hc, x, cy + dy, col);
      }
    }
    circle(hc, 32, 49 + bob, 4.4, 0x161a29);
    circle(hc, 32, 49 + bob, 3.2, 0xd9961e);
    circle(hc, 31.5, 48.5 + bob, 2.3, 0xffe46b);
    setPx(hc, 30, 47 + bob, 0xffffff);
    rect(hc, 31, 50 + bob, 3, 1, 0x5c3610);
    huskyFrames.push(dst);
  }
  await saveRawStrip(huskyFrames, 92, 80, path.join(spritesDir, 'npc-husky-sheet.png'));

  // --- 6. SPIKY CHESTNUT ROLLER (28x28 -> 56x56) ---
  // Glossy 16-bit shaded mahogany-amber chestnut shell with jagged spiky burrs & squinting angry eyes!
  const nut = createCanvas(28, 28);
  // 8 sculpted sharp golden-olive husk spikes radiating around shell
  const spikeDirs = [
    [14, 2], [22, 5], [26, 14], [22, 23],
    [14, 26], [6, 23], [2, 14], [6, 5],
  ];
  for (const [sx, sy] of spikeDirs) {
    line(nut, 14, 14, sx, sy, 0x8f5b22, 3.2);
    line(nut, 14, 14, sx, sy, 0xd49c42, 1.5);
    setPx(nut, sx, sy, 0xffe08a);
  }
  // Glossy shaded mahogany chestnut sphere
  for (let y = 5; y <= 23; y++) {
    for (let x = 5; x <= 23; x++) {
      const nx = (x - 14) / 8.5;
      const ny = (y - 14) / 8.5;
      const d = nx * nx + ny * ny;
      if (d > 1) continue;
      const l = -nx * 0.55 - ny * 0.65;
      let col = 0x7a3a1d;
      if (l > 0.55) col = 0xe39452; // glossy specular chestnut highlight
      else if (l > 0.2) col = 0xb5622e;
      else if (l > -0.25) col = 0x874120;
      else col = 0x542411;
      setPx(nut, x, y, col);
    }
  }
  // Expressive squinting grumpy eyes + furrowed dark brows!
  rect(nut, 9, 12, 3, 3, 0xfff8e8);
  rect(nut, 16, 12, 3, 3, 0xfff8e8);
  rect(nut, 10, 13, 2, 2, 0x161221);
  rect(nut, 17, 13, 2, 2, 0x161221);
  line(nut, 8, 10, 13, 12, 0x241008, 1.4);
  line(nut, 20, 10, 15, 12, 0x241008, 1.4);
  rect(nut, 12, 17, 4, 1, 0x2b1209);
  outline(nut, 0x1b0f0a);
  await save2x(nut, path.join(spritesDir, 'enemy-chestnut.png'));
}
