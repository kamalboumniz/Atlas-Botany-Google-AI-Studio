#!/usr/bin/env node
/**
 * Converts all final high-res images in assets-src/final/ plus documentary origin/cooperative
 * photos into responsive WebP + AVIF variants under public/images/ at 400, 800, and 1200 px widths.
 *
 * Budgets checked automatically:
 *   - Product cards (800w WebP): < 150 KB
 *   - Hero / scenes (1200w WebP): < 300 KB
 *
 * Usage:
 *   node scripts/optimize-images.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const FINAL_DIR = path.join(ROOT, 'assets-src', 'final');
const OUT_DIR = path.join(ROOT, 'public', 'images');
const WIDTHS = [400, 800, 1200];

const EXTRA_DOCUMENTARY = [
  { src: 'src/assets/images/cooperative_women_press_1797621955418.jpg', name: 'cooperative-press' },
  { src: 'src/assets/images/origin_dades_roses_1797671860922.jpg', name: 'origin-dades' },
  { src: 'src/assets/images/origin_moulouya_clay_1797671861651.jpg', name: 'origin-moulouya' },
  { src: 'src/assets/images/origin_atlas_argan_1797671862721.jpg', name: 'origin-argan' },
];

fs.mkdirSync(OUT_DIR, { recursive: true });

async function convertOne(srcPath, baseName) {
  const isHeroOrScene = baseName === 'hero-showcase' || baseName === 'courtyard-showcase' || baseName.startsWith('origin-') || baseName === 'cooperative-press';
  const results = {};

  for (const w of WIDTHS) {
    const webpPath = path.join(OUT_DIR, `${baseName}-${w}.webp`);
    const avifPath = path.join(OUT_DIR, `${baseName}-${w}.avif`);

    const pipeline = sharp(srcPath).resize({ width: w, withoutEnlargement: true });

    await pipeline
      .clone()
      .webp({ quality: w === 400 ? 78 : isHeroOrScene ? 80 : 82, effort: 4 })
      .toFile(webpPath);

    await pipeline
      .clone()
      .avif({ quality: w === 400 ? 52 : isHeroOrScene ? 54 : 56, effort: 3 })
      .toFile(avifPath);

    results[w] = {
      webp: fs.statSync(webpPath).size,
      avif: fs.statSync(avifPath).size,
    };
  }

  return results;
}

async function main() {
  const jobs = [];
  if (fs.existsSync(FINAL_DIR)) {
    const files = fs.readdirSync(FINAL_DIR).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort();
    for (const f of files) {
      jobs.push({
        srcPath: path.join(FINAL_DIR, f),
        name: f.replace(/\.(jpe?g|png)$/i, ''),
      });
    }
  }
  for (const doc of EXTRA_DOCUMENTARY) {
    const p = path.join(ROOT, doc.src);
    if (fs.existsSync(p)) {
      jobs.push({ srcPath: p, name: doc.name });
    }
  }

  let totalBytes = 0;
  let maxCard800 = { name: '', bytes: 0 };
  let maxHero1200 = { name: '', bytes: 0 };
  let budgetFailures = 0;

  for (const job of jobs) {
    const res = await convertOne(job.srcPath, job.name);
    for (const w of WIDTHS) {
      totalBytes += res[w].webp + res[w].avif;
    }
    const isHeroOrScene = job.name === 'hero-showcase' || job.name === 'courtyard-showcase' || job.name.startsWith('origin-') || job.name === 'cooperative-press';
    if (isHeroOrScene) {
      if (res[1200].webp > maxHero1200.bytes) maxHero1200 = { name: job.name, bytes: res[1200].webp };
      if (res[1200].webp > 300 * 1024) {
        console.warn(`BUDGET WARN hero/scene ${job.name}-1200.webp = ${(res[1200].webp / 1024).toFixed(1)} KB (>300 KB)`);
        budgetFailures++;
      }
    } else {
      if (res[800].webp > maxCard800.bytes) maxCard800 = { name: job.name, bytes: res[800].webp };
      if (res[800].webp > 150 * 1024) {
        console.warn(`BUDGET WARN card ${job.name}-800.webp = ${(res[800].webp / 1024).toFixed(1)} KB (>150 KB)`);
        budgetFailures++;
      }
    }
  }

  console.log(`Optimized ${jobs.length} source images -> ${jobs.length * WIDTHS.length * 2} WebP/AVIF files in public/images/`);
  console.log(`Total size on disk: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`Largest 800w card WebP:  ${maxCard800.name}-800.webp (${(maxCard800.bytes / 1024).toFixed(1)} KB / 150 KB budget)`);
  console.log(`Largest 1200w hero WebP: ${maxHero1200.name}-1200.webp (${(maxHero1200.bytes / 1024).toFixed(1)} KB / 300 KB budget)`);
  console.log(`Budget violations: ${budgetFailures}`);
  if (budgetFailures > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
