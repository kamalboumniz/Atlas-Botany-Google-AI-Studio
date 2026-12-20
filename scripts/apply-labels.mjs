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
  const ink = opts.inkColor || '#11100E';
  const mutedInk = opts.inkColor ? '#2c190d' : '#26241f';
  const cx = W / 2;

  if (spec.kind === 'tag') {
    // Cloth cuff tag (kessa-exfoliating-glove): emblem + AtlasBotany + English + Arabic substance name
    const fsBrand = Math.max(18, Math.min(W * 0.145, H * 0.25));
    const enFs = Math.max(12, Math.min(W * 0.088, H * 0.15));
    const arFs = Math.max(13, Math.min(W * 0.102, H * 0.175));
    const emblemW = Math.min(W * 0.18, H * 0.24);
    const emblemH = emblemW * (36 / 48);
    const gap1 = H * 0.035;
    const gap2 = H * 0.045;
    const gap3 = H * 0.035;
    const stackH = emblemH + gap1 + fsBrand * 0.8 + gap2 + enFs * 0.8 + gap3 + arFs * 0.8;
    const emblemY = Math.max(H * 0.05, (H - stackH) / 2);
    const brandY = emblemY + emblemH + gap1 + fsBrand * 0.78;
    const enY = brandY + gap2 + enFs * 0.78;
    const arY = enY + gap3 + arFs * 0.72;
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(${(cx - emblemW / 2).toFixed(1)}, ${emblemY.toFixed(1)}) scale(${(emblemW / 48).toFixed(4)})" fill="none" stroke="${ink}" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round">
        <path d="M24 30C24 21 24 12 24 5" />
        <path d="M24 28C18.5 22 18 12.5 24 5C30 12.5 29.5 22 24 28Z" />
        <path d="M24 29C15.5 26 11 19 11.5 11.5C17.5 13.5 21.5 20 24 29Z" />
        <path d="M24 29C32.5 26 37 19 36.5 11.5C30.5 13.5 26.5 20 24 29Z" />
        <path d="M24 30C15 30 7.5 26.5 4.5 21C11 20 18.5 24 24 30Z" />
        <path d="M24 30C33 30 40.5 26.5 43.5 21C37 20 29.5 24 24 30Z" />
        <path d="M18 32.5H30" />
      </g>
      <text x="${cx}" y="${brandY.toFixed(1)}" text-anchor="middle" font-family="Noto Serif Display" font-size="${fsBrand.toFixed(1)}" letter-spacing="0.3" fill="${ink}" stroke="${ink}" stroke-width="0.6" paint-order="stroke fill">AtlasBotany</text>
      <text x="${cx}" y="${enY.toFixed(1)}" text-anchor="middle" font-family="Noto Serif" font-size="${enFs.toFixed(1)}" fill="${ink}" stroke="${ink}" stroke-width="0.25" paint-order="stroke fill">${escapeXml(spec.en)}</text>
      <text x="${cx}" y="${arY.toFixed(1)}" text-anchor="middle" direction="rtl" unicode-bidi="bidi-override" font-family="Noto Naskh Arabic" font-weight="700" font-size="${arFs.toFixed(1)}" fill="${ink}">${escapeXml(spec.ar)}</text>
    </svg>`;
  }

  if (spec.kind === 'engrave') {
    // Wood comb spine engraving: centered [emblem] AtlasBotany | Atlas Cedar Comb
    const fsBrand = Math.max(18, Math.min(W * 0.050, H * 0.48));
    const fsSub = Math.max(14, Math.min(W * 0.036, H * 0.34));
    const emblemW = Math.min(H * 0.58, W * 0.068);
    const emblemH = emblemW * (36 / 48);
    const emblemY = (H - emblemH) / 2;
    const dividerX = W * 0.50;
    const gap = Math.round(W * 0.026);
    const brandEndX = dividerX - gap;
    const emblemX = brandEndX - fsBrand * 6.05 - emblemW;
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(${emblemX.toFixed(1)}, ${emblemY.toFixed(1)}) scale(${(emblemW / 48).toFixed(4)})" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M24 30C24 21 24 12 24 5" />
        <path d="M24 28C18.5 22 18 12.5 24 5C30 12.5 29.5 22 24 28Z" />
        <path d="M24 29C15.5 26 11 19 11.5 11.5C17.5 13.5 21.5 20 24 29Z" />
        <path d="M24 29C32.5 26 37 19 36.5 11.5C30.5 13.5 26.5 20 24 29Z" />
        <path d="M24 30C15 30 7.5 26.5 4.5 21C11 20 18.5 24 24 30Z" />
        <path d="M24 30C33 30 40.5 26.5 43.5 21C37 20 29.5 24 24 30Z" />
        <path d="M18 32.5H30" />
      </g>
      <text x="${brandEndX.toFixed(1)}" y="${(H * 0.66).toFixed(1)}" text-anchor="end" font-family="Noto Serif Display" font-size="${fsBrand.toFixed(1)}" letter-spacing="0.4" fill="${ink}" stroke="${ink}" stroke-width="0.65" paint-order="stroke fill">AtlasBotany</text>
      <line x1="${dividerX.toFixed(1)}" y1="${(H * 0.24).toFixed(1)}" x2="${dividerX.toFixed(1)}" y2="${(H * 0.76).toFixed(1)}" stroke="${ink}" stroke-opacity="0.6" stroke-width="2" />
      <text x="${(dividerX + gap).toFixed(1)}" y="${(H * 0.63).toFixed(1)}" text-anchor="start" font-family="Noto Serif" font-size="${fsSub.toFixed(1)}" letter-spacing="0.4" fill="${ink}" stroke="${ink}" stroke-width="0.32" paint-order="stroke fill">${escapeXml(spec.en)}</text>
    </svg>`;
  }

  // Standard full AtlasBotany apothecary label (enlarged, darkened #11100E ink on cream stock):
  // 1. Thickened leaf emblem + bold-optical "AtlasBotany"
  // 2. Crisp thin divider
  // 3. English name (1-2 lines)
  // 4. Bold RTL Arabic name (directly below English)
  // 5. Crisp variant size
  const enLines = wrapEnglish(spec.en, spec.en.length > 22 ? 16 : 19);
  const isCompact = H / W < 0.78;
  const isVeryCompact = H / W < 0.56;

  const emblemW = Math.min(W * 0.21, H * (isVeryCompact ? 0.18 : isCompact ? 0.165 : 0.145));
  const emblemH = emblemW * (36 / 48);
  const brandFs = Math.min(W * 0.144, H * (isVeryCompact ? 0.195 : isCompact ? 0.16 : 0.142));
  const enFs = Math.min(W * (enLines.length > 1 ? 0.076 : 0.084), H * (isVeryCompact ? 0.118 : isCompact ? 0.102 : 0.088));
  const arLen = spec.ar.length;
  const arWidthFactor = arLen > 22 ? 0.072 : arLen > 18 ? 0.088 : arLen > 14 ? 0.098 : 0.11;
  const arFs = Math.min(W * arWidthFactor, H * (isVeryCompact ? 0.15 : isCompact ? 0.132 : 0.116));
  const sizeFs = Math.min(W * 0.062, H * (isVeryCompact ? 0.092 : isCompact ? 0.082 : 0.066));

  // Optical stroke weight keeps thin serif strokes crisp at small thumbnail scale
  const brandStroke = Math.max(0.38, Math.min(1.15, brandFs * 0.022));
  const enStroke = Math.max(0.18, Math.min(0.45, enFs * 0.015));
  const sizeStroke = Math.max(0.14, Math.min(0.35, sizeFs * 0.014));

  // Compute exact vertical stack height so the whole label block sits dead-center on the paper
  const gapEmblemBrand = brandFs * 0.24;
  const gapBrandDiv = H * (isCompact ? 0.04 : 0.044);
  const gapDivEn = enFs * 0.48;
  const enStep = enFs * 1.24;
  const enBlockH = enLines.length * enStep;
  const gapEnAr = arFs * 0.36;
  const gapArSize = spec.size ? sizeFs * 0.65 : 0;
  const totalStackH =
    emblemH + gapEmblemBrand + brandFs * 0.85 + gapBrandDiv + gapDivEn + enBlockH + gapEnAr + arFs * 0.85 + gapArSize + (spec.size ? sizeFs * 0.8 : 0);

  const emblemY = Math.max(H * 0.055, (H - totalStackH) / 2);
  const brandY = emblemY + emblemH + gapEmblemBrand + brandFs * 0.78;
  const dividerY = brandY + gapBrandDiv;
  const enStartY = dividerY + gapDivEn + enFs * 0.78;
  const enEndY = enStartY + (enLines.length - 1) * enStep;
  const arY = enEndY + enFs * 0.24 + gapEnAr + arFs * 0.72;
  const sizeY = spec.size ? arY + arFs * 0.24 + gapArSize + sizeFs * 0.65 : arY;

  const enSvg = enLines
    .map(
      (line, idx) =>
        `<text x="${cx}" y="${(enStartY + idx * enStep).toFixed(1)}" text-anchor="middle" font-family="Noto Serif" font-size="${enFs.toFixed(1)}" fill="${ink}" stroke="${ink}" stroke-width="${enStroke.toFixed(2)}" paint-order="stroke fill">${escapeXml(line)}</text>`
    )
    .join('\n      ');

  const sizeSvg = spec.size
    ? `<text x="${cx}" y="${sizeY.toFixed(1)}" text-anchor="middle" font-family="Noto Serif" font-size="${sizeFs.toFixed(1)}" letter-spacing="0.9" fill="${mutedInk}" stroke="${mutedInk}" stroke-width="${sizeStroke.toFixed(2)}" paint-order="stroke fill">${escapeXml(spec.size)}</text>`
    : '';

  const lineHalf = W * 0.30;

  // Exact AtlasEmblem SVG path geometry from src/components/BotanicalVisual.tsx
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(${(cx - emblemW / 2).toFixed(1)}, ${emblemY.toFixed(1)}) scale(${(emblemW / 48).toFixed(4)})" fill="none" stroke="${ink}" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">
      <path d="M24 30C24 21 24 12 24 5" />
      <path d="M24 28C18.5 22 18 12.5 24 5C30 12.5 29.5 22 24 28Z" />
      <path d="M24 29C15.5 26 11 19 11.5 11.5C17.5 13.5 21.5 20 24 29Z" />
      <path d="M24 29C32.5 26 37 19 36.5 11.5C30.5 13.5 26.5 20 24 29Z" />
      <path d="M24 30C15 30 7.5 26.5 4.5 21C11 20 18.5 24 24 30Z" />
      <path d="M24 30C33 30 40.5 26.5 43.5 21C37 20 29.5 24 24 30Z" />
      <path d="M18 32.5H30" />
    </g>
    <text x="${cx}" y="${brandY.toFixed(1)}" text-anchor="middle" font-family="Noto Serif Display" font-size="${brandFs.toFixed(1)}" letter-spacing="0.25" fill="${ink}" stroke="${ink}" stroke-width="${brandStroke.toFixed(2)}" paint-order="stroke fill">AtlasBotany</text>
    <line x1="${(cx - lineHalf).toFixed(1)}" y1="${dividerY.toFixed(1)}" x2="${(cx + lineHalf).toFixed(1)}" y2="${dividerY.toFixed(1)}" stroke="${mutedInk}" stroke-opacity="0.72" stroke-width="${(scale * 0.72).toFixed(2)}" />
    ${enSvg}
    <text x="${cx}" y="${arY.toFixed(1)}" text-anchor="middle" direction="rtl" unicode-bidi="bidi-override" font-family="Noto Naskh Arabic" font-weight="700" font-size="${arFs.toFixed(1)}" fill="${ink}">${escapeXml(spec.ar)}</text>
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

  return sharp(dst, { raw: { width: w, height: h, channels } }).png().toBuffer();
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
  const effectiveOpacity = spec.kind === 'engrave' ? (pos.opacity ?? 0.90) : Math.max(pos.opacity ?? 0.98, 0.98);
  const inkLayer = await renderCurvedInkLayer(svg, pos.w, pos.h, pos.curve ?? 0.055, effectiveOpacity);

  const rotatedInput = pos.angle
    ? await sharp(inkLayer).rotate(pos.angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
    : inkLayer;

  let drawLeft = Math.round(pos.x);
  let drawTop = Math.round(pos.y);
  if (pos.angle && pos.cx != null && pos.cy != null) {
    const rm = await sharp(rotatedInput).metadata();
    drawLeft = Math.round(pos.cx - rm.width / 2);
    drawTop = Math.round(pos.cy - rm.height / 2);
  }

  const composites = [
    {
      input: rotatedInput,
      left: drawLeft,
      top: drawTop,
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
          <text x="${item.w}" y="${(item.h * 0.64).toFixed(1)}" text-anchor="middle" font-family="Noto Serif Display" font-size="${(item.w * 0.30).toFixed(1)}" fill="#11100E" stroke="#11100E" stroke-width="0.6" paint-order="stroke fill">AtlasBotany</text>
          <line x1="${(item.w * 0.36).toFixed(1)}" y1="${(item.h * 0.82).toFixed(1)}" x2="${(item.w * 1.64).toFixed(1)}" y2="${(item.h * 0.82).toFixed(1)}" stroke="#26241f" stroke-opacity="0.72" stroke-width="1.2" />
          <text x="${item.w}" y="${(item.h * 1.18).toFixed(1)}" text-anchor="middle" font-family="Noto Serif" font-size="${(item.w * 0.19).toFixed(1)}" fill="#11100E" stroke="#11100E" stroke-width="0.26" paint-order="stroke fill">${escapeXml(item.en)}</text>
          <text x="${item.w}" y="${(item.h * 1.62).toFixed(1)}" text-anchor="middle" direction="rtl" unicode-bidi="bidi-override" font-family="Noto Naskh Arabic" font-weight="700" font-size="${(item.w * 0.24).toFixed(1)}" fill="#11100E">${escapeXml(item.ar)}</text>
        </svg>`
      : buildLabelSvg({ en: item.en, ar: item.ar, size: item.size || '', kind: 'bottle' }, item.w, item.h);
    const ink = await renderCurvedInkLayer(svg, item.w, item.h, item.curve ?? 0.04, item.opacity ?? 0.98);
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

async function applyCenteredOverlays(targetFilePath, items, cropOffsetY = 0, useBlankSource = null) {
  const srcPath = useBlankSource || targetFilePath;
  if (!fs.existsSync(srcPath)) return false;

  const meta = await sharp(srcPath).metadata();
  const composites = [];
  for (const item of items) {
    const svg = item.compact
      ? (() => {
          const W = item.w * 2;
          const H = item.h * 2;
          const ink = item.inkColor || '#11100E';
          const brandFs = Math.min(W * 0.16, H * 0.30);
          const enFs = Math.min(W * 0.105, H * 0.21);
          const arFs = Math.min(W * 0.125, H * 0.24);
          return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
            <text x="${W / 2}" y="${(H * 0.33).toFixed(1)}" text-anchor="middle" font-family="Noto Serif Display" font-size="${brandFs.toFixed(1)}" fill="${ink}" stroke="${ink}" stroke-width="0.45" paint-order="stroke fill">AtlasBotany</text>
            <line x1="${(W * 0.2).toFixed(1)}" y1="${(H * 0.43).toFixed(1)}" x2="${(W * 0.8).toFixed(1)}" y2="${(H * 0.43).toFixed(1)}" stroke="${ink}" stroke-opacity="0.65" stroke-width="1" />
            <text x="${W / 2}" y="${(H * 0.65).toFixed(1)}" text-anchor="middle" font-family="Noto Serif" font-size="${enFs.toFixed(1)}" fill="${ink}" stroke="${ink}" stroke-width="0.22" paint-order="stroke fill">${escapeXml(item.en)}</text>
            <text x="${W / 2}" y="${(H * 0.90).toFixed(1)}" text-anchor="middle" direction="rtl" unicode-bidi="bidi-override" font-family="Noto Naskh Arabic" font-weight="700" font-size="${arFs.toFixed(1)}" fill="${ink}">${escapeXml(item.ar)}</text>
          </svg>`;
        })()
      : buildLabelSvg(
          { en: item.en, ar: item.ar, size: item.size || '', kind: item.kind || 'bottle' },
          item.w,
          item.h,
          { inkColor: item.inkColor }
        );
    const ink = await renderCurvedInkLayer(svg, item.w, item.h, item.curve ?? 0.04, item.opacity ?? 0.98);
    const rotated = item.angle
      ? await sharp(ink).rotate(item.angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
      : ink;
    const rm = await sharp(rotated).metadata();
    composites.push({
      input: rotated,
      left: Math.round(item.cx - rm.width / 2),
      top: Math.round(item.cy - cropOffsetY - rm.height / 2),
      blend: 'multiply',
    });
  }

  // Composite onto PNG buffer first
  let buf = await sharp(srcPath).composite(composites).png().toBuffer();

  // If reading from an uncropped 896x1200 blank ritual image, crop cleanly to 4:5 (896x1120)
  if (useBlankSource) {
    const targetRatio = 4 / 5;
    const curRatio = meta.width / meta.height;
    if (curRatio < targetRatio - 0.005) {
      const cropH = Math.round(meta.width / targetRatio);
      const top = Math.max(0, Math.round((meta.height - cropH) * 0.48));
      buf = await sharp(buf).extract({ left: 0, top, width: meta.width, height: cropH }).png().toBuffer();
    }
  }

  await sharp(buf).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toFile(targetFilePath);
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
        <text x="${v.w}" y="${(v.h * 0.56).toFixed(1)}" text-anchor="middle" font-family="Noto Serif Display" font-size="11.8" fill="#11100E" stroke="#11100E" stroke-width="0.28" paint-order="stroke fill">AtlasBotany</text>
        <line x1="${(v.w * 0.34).toFixed(1)}" y1="${(v.h * 0.72).toFixed(1)}" x2="${(v.w * 1.66).toFixed(1)}" y2="${(v.h * 0.72).toFixed(1)}" stroke="#26241f" stroke-opacity="0.72" stroke-width="1.0" />
        <text x="${v.w}" y="${(v.h * 1.07).toFixed(1)}" text-anchor="middle" font-family="Noto Serif" font-size="9.6" fill="#11100E" stroke="#11100E" stroke-width="0.16" paint-order="stroke fill">${escapeXml(v.en)}</text>
        <text x="${v.w}" y="${(v.h * 1.48).toFixed(1)}" text-anchor="middle" direction="rtl" unicode-bidi="bidi-override" font-family="Noto Naskh Arabic" font-weight="700" font-size="10.8" fill="#11100E">${escapeXml(v.ar)}</text>
        <text x="${v.w}" y="${(v.h * 1.84).toFixed(1)}" text-anchor="middle" font-family="Noto Serif" font-size="8.8" fill="#26241f">10 ml</text>
      </svg>`;
      const ink = await renderCurvedInkLayer(svg, v.w, v.h, 0.05, 0.98);
      vialComposites.push({ input: ink, left: v.x, top: v.y - 38, blend: 'multiply' });
    }
    const updatedBuf = await sharp(discoveryBlank).composite(vialComposites).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer();
    fs.writeFileSync(discoveryBlank, updatedBuf);
    console.log('labeled 5 mini 10 ml vials inside oil-discovery-set.jpg');
  }

  // Label every inner vessel inside the 4 other ritual sets (coords on 896x1200 blank; cropTop = 38px)
  const runSet = (slug) => ids.length === 0 || ids.includes(slug);

  if (runSet('hammam-ritual-box')) {
    await applyCenteredOverlays(
      path.join(FINAL_DIR, 'hammam-ritual-box.jpg'),
      [
        { cx: 228, cy: 698, w: 88, h: 56, angle: -15, en: 'Beldi Black Soap', ar: 'الصابون البلدي', compact: true, curve: 0.04 },
        { cx: 354, cy: 891, w: 90, h: 64, angle: 0, en: 'Rhassoul Clay', ar: 'الغاسول', size: '200 g', curve: 0.04 },
        { cx: 500, cy: 882, w: 58, h: 62, angle: 0, en: 'Argan Oil', ar: 'زيت الأركان', size: '30 ml', curve: 0.05 },
      ],
      38
    );
    console.log('labeled 3 inner vessels inside hammam-ritual-box.jpg');
  }

  if (runSet('face-ritual-set')) {
    await applyCenteredOverlays(
      path.join(FINAL_DIR, 'face-ritual-set.jpg'),
      [
        { cx: 256, cy: 650, w: 94, h: 102, angle: -11, en: 'Rose Water', ar: 'ماء الورد', size: '100 ml', curve: 0.04 },
        { cx: 410, cy: 652, w: 104, h: 74, angle: 4, en: 'Rhassoul Clay', ar: 'الغاسول', size: '200 g', curve: 0.04 },
        { cx: 242, cy: 792, w: 66, h: 68, angle: -31, en: 'Prickly Pear', ar: 'التين الشوكي', size: '30 ml', curve: 0.04 },
        { cx: 435, cy: 800, w: 78, h: 92, angle: 34, en: 'Argan Oil', ar: 'زيت الأركان', size: '50 ml', curve: 0.04 },
      ],
      38
    );
    console.log('labeled 4 inner vessels inside face-ritual-set.jpg');
  }

  if (runSet('hair-ritual-set')) {
    await applyCenteredOverlays(
      path.join(FINAL_DIR, 'hair-ritual-set.jpg'),
      [
        { cx: 204, cy: 874, w: 94, h: 96, angle: -19, en: 'Rhassoul Clay', ar: 'الغاسول', size: '200 g', curve: 0.04 },
        { cx: 344, cy: 838, w: 84, h: 98, angle: -20, en: 'Amla-Argan Oil', ar: 'أركان · الأملج', size: '50 ml', curve: 0.04 },
      ],
      38
    );
    console.log('labeled 2 inner vessels inside hair-ritual-set.jpg');
  }

  if (runSet('gift-box')) {
    await applyCenteredOverlays(
      path.join(FINAL_DIR, 'gift-box.jpg'),
      [
        { cx: 212, cy: 786, w: 82, h: 100, angle: -13, en: 'Rose Water', ar: 'ماء الورد', size: '100 ml', curve: 0.04 },
        { cx: 334, cy: 768, w: 66, h: 78, angle: -14, en: 'Argan Oil', ar: 'زيت الأركان', size: '50 ml', curve: 0.04 },
        { cx: 432, cy: 650, w: 128, h: 48, angle: -12, en: 'Dried Rosebuds · 50 g', ar: 'براعم الورد', compact: true, curve: 0, inkColor: '#241409', opacity: 0.92 },
      ],
      38
    );
    console.log('labeled 3 inner items inside gift-box.jpg');
  }

  // Label the 4 *_ritual.jpg lifestyle photos that expose blank product labels
  if (ids.length === 0 || args.includes('--rituals')) {
    await applyCenteredOverlays(
      path.join(FINAL_DIR, 'amber-glass-dropper-bottle_ritual.jpg'),
      [{ cx: 350, cy: 847, w: 132, h: 162, angle: 0, en: 'Refillable Bottle', ar: 'قارورة قابلة لإعادة التعبئة', size: '30 ml', curve: 0.055 }],
      0,
      path.join(BLANK_DIR, 'amber-glass-dropper-bottle_ritual.jpg')
    );
    await applyCenteredOverlays(
      path.join(FINAL_DIR, 'beldi-black-soap_ritual.jpg'),
      [{ cx: 321, cy: 967, w: 140, h: 100, angle: 0, en: 'Beldi Black Soap', ar: 'الصابون البلدي', size: '250 g', curve: 0.05 }],
      0,
      path.join(BLANK_DIR, 'beldi-black-soap_ritual.jpg')
    );
    await applyCenteredOverlays(
      path.join(FINAL_DIR, 'orange-blossom-water_ritual.jpg'),
      [{ cx: 602, cy: 508, w: 48, h: 66, angle: 12, en: 'Orange Blossom', ar: 'ماء زهر البرتقال', size: '100 ml', curve: 0.03 }],
      0,
      path.join(BLANK_DIR, 'orange-blossom-water_ritual.jpg')
    );
    await applyCenteredOverlays(
      path.join(FINAL_DIR, 'damask-rose-water_ritual.jpg'),
      [{ cx: 264, cy: 632, w: 84, h: 52, angle: 34, en: 'Rose Water', ar: 'ماء الورد', compact: true, curve: 0 }],
      0,
      path.join(BLANK_DIR, 'damask-rose-water_ritual.jpg')
    );
    console.log('labeled 4 lifestyle ritual photos');
  }

  if (ids.length === 0 || args.includes('--scenes')) {
    // Moroccan Hero showcase (1200x896): Damask Rose Water spray, Rhassoul Clay jar, Argan Oil dropper
    await processScene('hero-showcase.jpg', [
      { x: 273, y: 428, w: 136, h: 208, en: 'Damask Rose Water', ar: 'ماء الورد الدمشقي', size: '100 ml', curve: 0.05, opacity: 0.98 },
      { x: 505, y: 492, w: 208, h: 168, en: 'Rhassoul Clay', ar: 'الغاسول', size: '200 g', curve: 0.04, opacity: 0.98 },
      { x: 812, y: 482, w: 128, h: 156, en: 'Argan Oil', ar: 'زيت الأركان', size: '30 ml', curve: 0.05, opacity: 0.98 },
    ]);
    // Moroccan Courtyard showcase (1376x768): amber dropper, clear golden dropper, rose water spray, rhassoul jar
    await processScene('courtyard-showcase.jpg', [
      { x: 483, y: 502, w: 73, h: 94, en: 'Black Seed Oil', ar: 'حبة البركة', mini: true, curve: 0.04, opacity: 0.98 },
      { x: 598, y: 504, w: 73, h: 94, en: 'Argan Oil', ar: 'زيت الأركان', mini: true, curve: 0.04, opacity: 0.98 },
      { x: 728, y: 475, w: 82, h: 112, en: 'Rose Water', ar: 'ماء الورد', mini: true, curve: 0.04, opacity: 0.98 },
      { x: 860, y: 513, w: 124, h: 88, en: 'Rhassoul Clay', ar: 'الغاسول', mini: true, curve: 0.04, opacity: 0.98 },
    ]);
  }

  savePositions(positions);
  console.log(`Done. Labeled ${count} product image(s).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
