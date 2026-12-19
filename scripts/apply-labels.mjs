#!/usr/bin/env node
/**
 * Composites real AtlasBotany typography (Noto Serif Display, Noto Serif, Noto Naskh Arabic RTL)
 * + exact AtlasBotany leaf emblem onto blank-label product photographs in assets-src/blank/.
 *
 * Uses sharp + librsvg (Pango/HarfBuzz) so Arabic text shapes and joins strictly RTL.
 * Positions are stored in scripts/label-positions.json and auto-detected when missing.
 *
 * Usage:
 *   node scripts/apply-labels.mjs                  # process all present blank files
 *   node scripts/apply-labels.mjs cosmetic-argan   # process specific id(s)
 *   node scripts/apply-labels.mjs --zoom           # also save 200% label crops in scripts/_zoom/
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { LABEL_SPECS } from './label-data.mjs';

const ROOT = process.cwd();
const BLANK_DIR = path.join(ROOT, 'assets-src', 'blank');
const FINAL_DIR = path.join(ROOT, 'assets-src', 'final');
const POSITIONS_PATH = path.join(ROOT, 'scripts', 'label-positions.json');
const ZOOM_DIR = path.join(ROOT, 'scripts', '_zoom');

fs.mkdirSync(FINAL_DIR, { recursive: true });

function loadPositions() {
  if (!fs.existsSync(POSITIONS_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(POSITIONS_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function savePositions(positions) {
  fs.writeFileSync(POSITIONS_PATH, `${JSON.stringify(positions, null, 2)}\n`, 'utf8');
}

function escapeXml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function wrapEnglish(text, maxChars = 19) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxChars || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Automatically locate the blank cream textured paper label on a bottle/jar/pouch.
 * Searches the central-left region for bright, warm, low-saturation paper pixels.
 */
async function detectBlankLabel(imgPath, kind = 'bottle') {
  const { data, info } = await sharp(imgPath).raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  const getLum = (x, y) => {
    const idx = (y * width + x) * channels;
    return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  };
  const getRgb = (x, y) => {
    const idx = (y * width + x) * channels;
    return [data[idx], data[idx + 1], data[idx + 2]];
  };

  const x0 = Math.floor(width * (kind === 'box' ? 0.14 : 0.24));
  const x1 = Math.floor(width * (kind === 'box' ? 0.80 : 0.68));
  const y0 = Math.floor(height * (kind === 'box' ? 0.10 : 0.44));
  const y1 = Math.floor(height * (kind === 'box' ? 0.58 : 0.78));

  // Detect left edge (sharp jump into bright sunlit cream paper) & right edge (drop or
  // hue shift off the paper onto glass/background) on every row using smoothed averages.
  const rowRuns = [];
  for (let y = y0; y < y1; y++) {
    let bestRun = null;
    for (let x = x0 + 5; x < x1 - 80; x++) {
      const lum = getLum(x, y);
      const prev = (getLum(x - 4, y) + getLum(x - 5, y)) / 2;
      const [r, g] = getRgb(x, y);
      if (lum >= 204 && lum - prev >= 14 && r >= g - 4) {
        let endX = x;
        let smoothL = lum;
        for (let xx = x + 3; xx < x1 - 2; xx++) {
          const [rr, gg, bb] = getRgb(xx, y);
          const ll = 0.299 * rr + 0.587 * gg + 0.114 * bb;
          const nextL = getLum(Math.min(x1 - 1, xx + 2), y);
          const mx = Math.max(rr, gg, bb);
          const mn = Math.min(rr, gg, bb);
          const st = mx > 0 ? (mx - mn) / mx : 0;
          // Sharp discontinuity (paper edge onto glass/background)
          if (Math.abs(ll - smoothL) > 16 || Math.abs(nextL - ll) > 16) break;
          if (ll < 92 || st > 0.55) break;
          // Reject stone background reflections that jump back up sharply
          if (xx - x > 70 && nextL - smoothL > 14) break;
          smoothL = smoothL * 0.7 + ll * 0.3;
          endX = xx;
        }
        const runW = endX - x;
        const minW = Math.floor(width * (kind === 'box' ? 0.18 : 0.14));
        const maxW = Math.floor(width * (kind === 'box' ? 0.52 : 0.33));
        if (runW >= minW && runW <= maxW) {
          if (!bestRun || runW > bestRun.w) bestRun = { y, l: x, r: endX, w: runW };
        }
        x = Math.max(x + 1, endX);
      }
    }
    if (bestRun) rowRuns.push(bestRun);
  }

  let bestBand = [];
  let curBand = [];
  for (let i = 0; i < rowRuns.length; i++) {
    const run = rowRuns[i];
    const prev = curBand[curBand.length - 1];
    if (!prev || (run.y - prev.y <= 6 && Math.abs(run.l - prev.l) <= 22 && Math.abs(run.r - prev.r) <= 28)) {
      curBand.push(run);
    } else {
      if (curBand.length > bestBand.length) bestBand = curBand;
      curBand = [run];
    }
  }
  if (curBand.length > bestBand.length) bestBand = curBand;

  const fallback = bestBand.length < Math.floor(height * 0.08);
  let rawX, rawY, rawW, rawH;
  if (fallback) {
    rawX = Math.round(width * 0.38);
    rawY = Math.round(height * 0.54);
    rawW = Math.round(width * 0.21);
    rawH = Math.round(height * 0.19);
  } else {
    const ls = bestBand.map((b) => b.l).sort((a, b) => a - b);
    const rs = bestBand.map((b) => b.r).sort((a, b) => a - b);
    rawX = ls[Math.floor(ls.length / 2)];
    rawY = bestBand[0].y;
    rawW = rs[Math.floor(rs.length / 2)] - rawX;
    rawH = bestBand[bestBand.length - 1].y - bestBand[0].y;
  }

  const padX = Math.round(rawW * 0.06);
  const padY = Math.round(rawH * 0.06);
  return {
    x: rawX + padX,
    y: rawY + padY,
    w: Math.max(60, rawW - padX * 2),
    h: Math.max(60, rawH - padY * 2),
    curve: kind === 'bottle' ? 0.055 : kind === 'jar' ? 0.04 : 0.0,
    angle: 0,
    opacity: kind === 'engrave' ? 0.72 : 0.90,
    inkColor: kind === 'engrave' ? '#3a2214' : '#22211d',
    auto: true,
    ...(fallback ? { fallback: true } : {}),
  };
}

/**
 * Build crisp SVG label artwork at 2x scale using the exact AtlasBotany emblem and real fonts.
 */
function buildLabelSvg(spec, targetW, targetH, opts = {}) {
  const scale = 2;
  const W = Math.round(targetW * scale);
  const H = Math.round(targetH * scale);
  const ink = opts.inkColor || '#22211d';
  const mutedInk = opts.inkColor ? '#4a2e1d' : '#43413b';
  const cx = W / 2;

  if (spec.kind === 'tag') {
    const fsBrand = Math.max(14, Math.min(W * 0.145, H * 0.34));
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <text x="${cx}" y="${H * 0.54}" text-anchor="middle" font-family="Noto Serif Display" font-size="${fsBrand.toFixed(1)}" letter-spacing="0.4" fill="${ink}">AtlasBotany</text>
    </svg>`;
  }

  if (spec.kind === 'engrave') {
    const fsBrand = Math.max(14, Math.min(W * 0.125, H * 0.48));
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <text x="${cx}" y="${H * 0.62}" text-anchor="middle" font-family="Noto Serif Display" font-size="${fsBrand.toFixed(1)}" letter-spacing="0.5" fill="${ink}">AtlasBotany</text>
    </svg>`;
  }

  // Standard full AtlasBotany apothecary label:
  // 1. Leaf emblem + "AtlasBotany"
  // 2. Thin subtle divider
  // 3. English name (1-2 lines)
  // 4. Arabic name (RTL, directly below English)
  // 5. Smallest variant size
  const enLines = wrapEnglish(spec.en, spec.en.length > 22 ? 17 : 20);
  const isCompact = H / W < 0.78;

  const emblemW = Math.min(W * 0.19, H * (isCompact ? 0.15 : 0.135));
  const emblemH = emblemW * (36 / 48);
  const brandFs = Math.min(W * 0.122, H * (isCompact ? 0.14 : 0.115));
  const enFs = Math.min(W * (enLines.length > 1 ? 0.072 : 0.078), H * (isCompact ? 0.095 : 0.078));
  const arFs = Math.min(W * 0.098, H * (isCompact ? 0.128 : 0.105));
  const sizeFs = Math.min(W * 0.056, H * (isCompact ? 0.075 : 0.058));

  // Compute exact vertical stack height so the whole label block sits dead-center on the paper
  const gapEmblemBrand = brandFs * 0.28;
  const gapBrandDiv = H * 0.045;
  const gapDivEn = enFs * 0.55;
  const enStep = enFs * 1.26;
  const enBlockH = enLines.length * enStep;
  const gapEnAr = arFs * 0.42;
  const gapArSize = spec.size ? sizeFs * 0.75 : 0;
  const totalStackH =
    emblemH + gapEmblemBrand + brandFs * 0.85 + gapBrandDiv + gapDivEn + enBlockH + gapEnAr + arFs * 0.85 + gapArSize + (spec.size ? sizeFs * 0.8 : 0);

  const emblemY = Math.max(H * 0.08, (H - totalStackH) / 2);
  const brandY = emblemY + emblemH + gapEmblemBrand + brandFs * 0.78;
  const dividerY = brandY + gapBrandDiv;
  const enStartY = dividerY + gapDivEn + enFs * 0.78;
  const enEndY = enStartY + (enLines.length - 1) * enStep;
  const arY = enEndY + enFs * 0.25 + gapEnAr + arFs * 0.72;
  const sizeY = spec.size ? arY + arFs * 0.26 + gapArSize + sizeFs * 0.65 : arY;

  const enSvg = enLines
    .map(
      (line, idx) =>
        `<text x="${cx}" y="${(enStartY + idx * enStep).toFixed(1)}" text-anchor="middle" font-family="Noto Serif" font-size="${enFs.toFixed(1)}" fill="${ink}">${escapeXml(line)}</text>`
    )
    .join('\n      ');

  const sizeSvg = spec.size
    ? `<text x="${cx}" y="${sizeY.toFixed(1)}" text-anchor="middle" font-family="Noto Serif" font-size="${sizeFs.toFixed(1)}" letter-spacing="0.8" fill="${mutedInk}">${escapeXml(spec.size)}</text>`
    : '';

  const lineHalf = W * 0.25;

  // Exact AtlasEmblem SVG path geometry from src/components/BotanicalVisual.tsx
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(${(cx - emblemW / 2).toFixed(1)}, ${emblemY.toFixed(1)}) scale(${(emblemW / 48).toFixed(4)})" fill="none" stroke="${ink}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
      <path d="M24 30C24 21 24 12 24 5" />
      <path d="M24 28C18.5 22 18 12.5 24 5C30 12.5 29.5 22 24 28Z" />
      <path d="M24 29C15.5 26 11 19 11.5 11.5C17.5 13.5 21.5 20 24 29Z" />
      <path d="M24 29C32.5 26 37 19 36.5 11.5C30.5 13.5 26.5 20 24 29Z" />
      <path d="M24 30C15 30 7.5 26.5 4.5 21C11 20 18.5 24 24 30Z" />
      <path d="M24 30C33 30 40.5 26.5 43.5 21C37 20 29.5 24 24 30Z" />
      <path d="M18 32.5H30" />
    </g>
    <text x="${cx}" y="${brandY.toFixed(1)}" text-anchor="middle" font-family="Noto Serif Display" font-size="${brandFs.toFixed(1)}" letter-spacing="0.2" fill="${ink}">AtlasBotany</text>
    <line x1="${(cx - lineHalf).toFixed(1)}" y1="${dividerY.toFixed(1)}" x2="${(cx + lineHalf).toFixed(1)}" y2="${dividerY.toFixed(1)}" stroke="${mutedInk}" stroke-opacity="0.45" stroke-width="${(scale * 0.55).toFixed(2)}" />
    ${enSvg}
    <text x="${cx}" y="${arY.toFixed(1)}" text-anchor="middle" direction="rtl" unicode-bidi="bidi-override" font-family="Noto Naskh Arabic" font-size="${arFs.toFixed(1)}" fill="${ink}">${escapeXml(spec.ar)}</text>
    ${sizeSvg}
  </svg>`;
}

/**
 * Apply smooth bilinear cylindrical curve + subtle 0.3px ink softness so serif hairlines
 * stay razor-sharp while wrapping optically around a real curved glass bottle.
 */
async function renderCurvedInkLayer(svgMarkup, targetW, targetH, curve = 0.055, opacity = 0.90) {
  const flatPng = await sharp(Buffer.from(svgMarkup))
    .resize(Math.round(targetW), Math.round(targetH), { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width: w, height: h, channels } = flatPng.info;
  const src = flatPng.data;
  const dst = Buffer.alloc(w * h * channels);
  const cx = (w - 1) / 2;
  const k = 0.65;
  const maxAsin = Math.asin(k);

  const sampleBilinear = (sx, sy, ch) => {
    if (sx < 0 || sy < 0 || sx >= w - 1 || sy >= h - 1) return 0;
    const x0 = Math.floor(sx);
    const y0 = Math.floor(sy);
    const fx = sx - x0;
    const fy = sy - y0;
    const i00 = (y0 * w + x0) * channels + ch;
    const i10 = (y0 * w + x0 + 1) * channels + ch;
    const i01 = ((y0 + 1) * w + x0) * channels + ch;
    const i11 = ((y0 + 1) * w + x0 + 1) * channels + ch;
    const top = src[i00] * (1 - fx) + src[i10] * fx;
    const bot = src[i01] * (1 - fx) + src[i11] * fx;
    return top * (1 - fy) + bot * fy;
  };

  for (let x = 0; x < w; x++) {
    const nx = cx > 0 ? (x - cx) / cx : 0; // -1..1
    const sx = curve > 0 ? cx + (Math.asin(Math.max(-k, Math.min(k, nx * k))) / maxAsin) * cx : x;
    const bowY = nx * nx * (h * curve * 0.30);
    const edgeShade = 1 - Math.abs(nx) * 0.05;
    for (let y = 0; y < h; y++) {
      const sy = y - bowY;
      if (sy < 0 || sy >= h - 1) continue;
      const dIdx = (y * w + x) * channels;
      dst[dIdx] = Math.round(sampleBilinear(sx, sy, 0));
      dst[dIdx + 1] = Math.round(sampleBilinear(sx, sy, 1));
      dst[dIdx + 2] = Math.round(sampleBilinear(sx, sy, 2));
      dst[dIdx + 3] = Math.round(sampleBilinear(sx, sy, 3) * opacity * edgeShade);
    }
  }

  return sharp(dst, { raw: { width: w, height: h, channels } }).blur(0.3).png().toBuffer();
}

async function processProduct(id, spec, positions, saveZoom) {
  const srcPath = path.join(BLANK_DIR, spec.file);
  if (!fs.existsSync(srcPath)) return false;

  const meta = await sharp(srcPath).metadata();
  const imgW = meta.width;
  const imgH = meta.height;

  const targetRatio = 4 / 5;
  const curRatio = imgW / imgH;
  let pos = positions[id];
  if (!pos || (pos.auto === true && !pos.locked)) {
    pos = await detectBlankLabel(srcPath, spec.kind);
    positions[id] = pos;
  }

  const svg = buildLabelSvg(spec, pos.w, pos.h, { inkColor: pos.inkColor });
  const inkLayer = await renderCurvedInkLayer(svg, pos.w, pos.h, pos.curve ?? 0.055, pos.opacity ?? 0.90);

  const rotatedInput = pos.angle
    ? await sharp(inkLayer).rotate(pos.angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
    : inkLayer;

  const composites = [
    {
      input: rotatedInput,
      left: Math.round(pos.x),
      top: Math.round(pos.y),
      blend: 'multiply',
    },
  ];

  // Step 1: Composite into a full-resolution PNG buffer FIRST so sharp never extracts before compositing
  const compositedBuf = await sharp(srcPath).composite(composites).png().toBuffer();

  // Step 2: Crop symmetrically to exact 4:5 vertical framing if taller/wider than 4:5
  const outPath = path.join(FINAL_DIR, spec.file);
  let finalPipe = sharp(compositedBuf);
  if (curRatio < targetRatio - 0.005) {
    const cropH = Math.round(imgW / targetRatio);
    const top = Math.max(0, Math.round((imgH - cropH) * 0.48));
    finalPipe = finalPipe.extract({ left: 0, top, width: imgW, height: cropH });
  } else if (curRatio > targetRatio + 0.005) {
    const cropW = Math.round(imgH * targetRatio);
    const left = Math.max(0, Math.round((imgW - cropW) * 0.3));
    finalPipe = finalPipe.extract({ left, top: 0, width: cropW, height: imgH });
  }

  await finalPipe.jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toFile(outPath);

  if (saveZoom) {
    fs.mkdirSync(ZOOM_DIR, { recursive: true });
    const extractLeft = Math.max(0, Math.round(pos.x - pos.w * 0.25));
    const extractTop = Math.max(0, Math.round(pos.y - pos.h * 0.2));
    const extractW = Math.min(imgW - extractLeft, Math.round(pos.w * 1.5));
    const extractH = Math.min(imgH - extractTop, Math.round(pos.h * 1.4));
    await sharp(compositedBuf)
      .extract({ left: extractLeft, top: extractTop, width: extractW, height: extractH })
      .resize({ width: extractW * 2 })
      .png()
      .toFile(path.join(ZOOM_DIR, `${id}_zoom.png`));
  }

  console.log(`labeled ${id} (${pos.w}x${pos.h} @ ${pos.x},${pos.y})${pos.locked ? ' [LOCKED]' : ''}`);
  return true;
}

async function processScene(filename, items, targetAspect = null) {
  const srcPath = path.join(BLANK_DIR, filename);
  if (!fs.existsSync(srcPath)) return false;

  const composites = [];
  for (const item of items) {
    const svg = item.mini
      ? `<svg width="${item.w * 2}" height="${item.h * 2}" viewBox="0 0 ${item.w * 2} ${item.h * 2}" xmlns="http://www.w3.org/2000/svg">
          <text x="${item.w}" y="${(item.h * 0.68).toFixed(1)}" text-anchor="middle" font-family="Noto Serif Display" font-size="${(item.w * 0.25).toFixed(1)}" fill="#22211d">AtlasBotany</text>
          <line x1="${(item.w * 0.45).toFixed(1)}" y1="${(item.h * 0.85).toFixed(1)}" x2="${(item.w * 1.55).toFixed(1)}" y2="${(item.h * 0.85).toFixed(1)}" stroke="#43413b" stroke-opacity="0.45" stroke-width="0.9" />
          <text x="${item.w}" y="${(item.h * 1.18).toFixed(1)}" text-anchor="middle" font-family="Noto Serif" font-size="${(item.w * 0.165).toFixed(1)}" fill="#22211d">${escapeXml(item.en)}</text>
          <text x="${item.w}" y="${(item.h * 1.58).toFixed(1)}" text-anchor="middle" direction="rtl" unicode-bidi="bidi-override" font-family="Noto Naskh Arabic" font-size="${(item.w * 0.21).toFixed(1)}" fill="#22211d">${escapeXml(item.ar)}</text>
        </svg>`
      : buildLabelSvg({ en: item.en, ar: item.ar, size: item.size || '', kind: 'bottle' }, item.w, item.h);
    const ink = await renderCurvedInkLayer(svg, item.w, item.h, item.curve ?? 0.04, item.opacity ?? 0.88);
    composites.push({ input: ink, left: Math.round(item.x), top: Math.round(item.y), blend: 'multiply' });
  }

  let buf = await sharp(srcPath).composite(composites).png().toBuffer();
  if (targetAspect) {
    const meta = await sharp(buf).metadata();
    const cur = meta.width / meta.height;
    if (cur > targetAspect + 0.01) {
      const nw = Math.round(meta.height * targetAspect);
      buf = await sharp(buf).extract({ left: Math.round((meta.width - nw) / 2), top: 0, width: nw, height: meta.height }).png().toBuffer();
    }
  }
  await sharp(buf).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toFile(path.join(FINAL_DIR, filename));
  console.log(`labeled scene ${filename} (${items.length} vessels)`);
  return true;
}

async function main() {
  const args = process.argv.slice(2);
  const saveZoom = args.includes('--zoom');
  const ids = args.filter((a) => !a.startsWith('--'));
  const targetIds = ids.length > 0 ? ids : Object.keys(LABEL_SPECS);
  const positions = loadPositions();

  let count = 0;
  for (const id of targetIds) {
    const spec = LABEL_SPECS[id];
    if (!spec) {
      console.warn(`Unknown id: ${id}`);
      continue;
    }
    const ok = await processProduct(id, spec, positions, saveZoom);
    if (ok) count++;
  }

  // Add mini labels onto the 5 × 10 ml amber vials inside oil-discovery-set (Section 8.5)
  const discoveryBlank = path.join(FINAL_DIR, 'oil-discovery-set.jpg');
  if (fs.existsSync(discoveryBlank) && (ids.length === 0 || ids.includes('oil-discovery-set'))) {
    const vialLabels = [
      { x: 191, y: 744, w: 42, h: 50, en: 'Argan', ar: 'الأركان' },
      { x: 269, y: 746, w: 42, h: 50, en: 'Prickly Pear', ar: 'التين الشوكي' },
      { x: 348, y: 750, w: 42, h: 50, en: 'Rose Argan', ar: 'أركان · الورد' },
      { x: 426, y: 754, w: 42, h: 50, en: 'Rosehip', ar: 'ثمر الورد' },
      { x: 504, y: 758, w: 42, h: 50, en: 'Almond', ar: 'اللوز الحلو' },
    ];
    // Adjust y by the 4:5 crop top offset applied to 896x1200 -> 896x1120 (top ~38px)
    const vialComposites = [];
    for (const v of vialLabels) {
      const svg = `<svg width="${v.w * 2}" height="${v.h * 2}" viewBox="0 0 ${v.w * 2} ${v.h * 2}" xmlns="http://www.w3.org/2000/svg">
        <text x="${v.w}" y="${(v.h * 0.56).toFixed(1)}" text-anchor="middle" font-family="Noto Serif Display" font-size="11.5" fill="#22211d">AtlasBotany</text>
        <line x1="${(v.w * 0.4).toFixed(1)}" y1="${(v.h * 0.72).toFixed(1)}" x2="${(v.w * 1.6).toFixed(1)}" y2="${(v.h * 0.72).toFixed(1)}" stroke="#43413b" stroke-opacity="0.45" stroke-width="0.8" />
        <text x="${v.w}" y="${(v.h * 1.06).toFixed(1)}" text-anchor="middle" font-family="Noto Serif" font-size="9" fill="#22211d">${escapeXml(v.en)}</text>
        <text x="${v.w}" y="${(v.h * 1.48).toFixed(1)}" text-anchor="middle" direction="rtl" unicode-bidi="bidi-override" font-family="Noto Naskh Arabic" font-size="10.5" fill="#22211d">${escapeXml(v.ar)}</text>
        <text x="${v.w}" y="${(v.h * 1.82).toFixed(1)}" text-anchor="middle" font-family="Noto Serif" font-size="8.5" fill="#43413b">10 ml</text>
      </svg>`;
      const ink = await renderCurvedInkLayer(svg, v.w, v.h, 0.05, 0.88);
      vialComposites.push({ input: ink, left: v.x, top: v.y - 38, blend: 'multiply' });
    }
    const updatedBuf = await sharp(discoveryBlank).composite(vialComposites).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer();
    fs.writeFileSync(discoveryBlank, updatedBuf);
    console.log('labeled 5 mini 10 ml vials inside oil-discovery-set.jpg');
  }

  if (ids.length === 0 || args.includes('--scenes')) {
    // Hero showcase (1200x896): Damask Rose Water spray, Rhassoul Clay jar, Argan Oil dropper
    await processScene('hero-showcase.jpg', [
      { x: 180, y: 498, w: 108, h: 146, en: 'Damask Rose Water', ar: 'ماء الورد الدمشقي', size: '100 ml', curve: 0.05 },
      { x: 360, y: 542, w: 144, h: 126, en: 'Rhassoul Clay', ar: 'الغاسول', size: '200 g', curve: 0.04 },
      { x: 562, y: 542, w: 84, h: 124, en: 'Argan Oil', ar: 'زيت الأركان', size: '30 ml', curve: 0.05 },
    ]);
    // Courtyard showcase (1376x768): amber dropper, clear dropper, rose water spray, rhassoul jar
    await processScene('courtyard-showcase.jpg', [
      { x: 556, y: 478, w: 46, h: 64, en: 'Black Seed Oil', ar: 'حبة البركة', mini: true, curve: 0.04 },
      { x: 635, y: 482, w: 46, h: 66, en: 'Argan Oil', ar: 'زيت الأركان', mini: true, curve: 0.04 },
      { x: 722, y: 458, w: 54, h: 72, en: 'Rose Water', ar: 'ماء الورد', mini: true, curve: 0.04 },
      { x: 808, y: 500, w: 80, h: 58, en: 'Rhassoul Clay', ar: 'الغاسول', mini: true, curve: 0.04 },
    ]);
  }

  savePositions(positions);
  console.log(`Done. Labeled ${count} product image(s).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
