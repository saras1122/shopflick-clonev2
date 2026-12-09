#!/usr/bin/env node
// Builds the demo catalogue (F2-AC17, OPEN_QUESTIONS Q7) from v1's bundled product photos.
//
//   node tools/pick-seed.mjs <path-to-v1>/frontend/src/assest/products
//
// Writes backend/src/main/resources/seed/catalog.json and seed/images/**. The output is committed;
// run this again only to change the selection. Prices and stock are made up (deterministic, from a
// hash of the name) and every description says so. No dependencies beyond Node 22.

import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PRODUCTS_PER_CATEGORY = 5;
const IMAGES_PER_PRODUCT = 4;
const MAX_IMAGE_BYTES = 300 * 1024;
const EXTENSIONS = new Set([".webp", ".jpg", ".jpeg", ".png"]);

// v1 folder → [category slug, label, price range in rupees]
const CATEGORIES = [
  ["airpodes", "airpodes", "Airpodes", [999, 4999]],
  ["camera", "camera", "Camera", [24999, 89999]],
  ["earphones", "earphones", "Earphones", [399, 2999]],
  ["mobile", "mobiles", "Mobiles", [7999, 39999]],
  ["mouse", "mouse", "Mouse", [299, 2499]],
  ["printers", "printers", "Printers", [3999, 19999]],
  ["processor", "processor", "Processor", [8999, 45999]],
  ["refrigerator", "refrigerator", "Refrigerator", [14999, 64999]],
  ["speakers", "speakers", "Speakers", [999, 14999]],
  ["trimmers", "trimmers", "Trimmers", [699, 3499]],
  ["TV", "televisions", "Televisions", [12999, 79999]],
  ["watches", "watches", "Watches", [1499, 9999]],
  ["shoes", "shoes", "Shoes", [1999, 8999]],
];

// v1's shoe photos are named by marketplace ids, so their names come from what each photo shows.
const SHOES = [
  ["Campus Casual Sneakers (White/Sky Blue)", "Campus", ["51w3cWQcFjL._SY695_.jpg"]],
  ["Puma Slip-On Running Shoes (Grey)", "Puma", ["61Z41yl3rAL._SY695_.jpg", "51XZfPtECWL._SY695_.jpg"]],
  ["Skechers GOrun Ride 10 Running Shoes (Black/Blue)", "Skechers", ["61XGeXQPu4L._SY695_.jpg"]],
  ["Skechers Trail Hiking Shoes (Olive)", "Skechers", ["71GVwYY3xoL._SX695_.jpg"]],
  ["Skechers D'Lux Fitness Sneakers (White/Aqua)", "Skechers", ["71tBAL-zujL._SY695_.jpg"]],
  ["Skechers D'Lux Walker Shoes (Charcoal/Orange)", "Skechers", ["81X+53NLZLL._SX695_.jpg"]],
  ["Skechers Knit Walking Shoes (Taupe)", "Skechers", ["81x0B3OTHtL._SX695_.jpg"]],
];

const source = process.argv[2];
if (!source) {
  console.error("usage: node tools/pick-seed.mjs <v1>/frontend/src/assest/products");
  process.exit(1);
}
const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(repo, "backend/src/main/resources/seed");
rmSync(join(out, "images"), { recursive: true, force: true });
mkdirSync(join(out, "images"), { recursive: true });

const hash = (text) => createHash("sha256").update(text).digest().readUInt32BE(0);
const slug = (text) =>
  text.normalize("NFKD").replace(/[^\x20-\x7E]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const isUsable = (file) => EXTENSIONS.has(extname(file).toLowerCase()) && statSync(file).size <= MAX_IMAGE_BYTES;

/** Groups "<name> <n>.<ext>" files into products, images in their numbered order. */
function groupByProduct(folder) {
  const products = new Map();
  for (const file of readdirSync(folder)) {
    const match = /^(.*?)\s+(\d+)\.[a-z]+$/i.exec(file.trim());
    if (!match || !isUsable(join(folder, file))) continue;
    const name = match[1].replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
    if (!products.has(name)) products.set(name, []);
    products.get(name).push([Number(match[2]), file]);
  }
  return [...products.entries()]
    .map(([name, files]) => [name, files.sort((a, b) => a[0] - b[0]).map(([, f]) => f)])
    .sort(([a], [b]) => a.localeCompare(b, "en"));
}

/** Evenly spaced picks across the sorted list, so one model family does not fill a category. */
function spread(items, count) {
  if (items.length <= count) return items;
  return Array.from({ length: count }, (_, i) => items[Math.floor((i * items.length) / count)]);
}

function price(name, [min, max]) {
  const h = hash(name);
  const mrp = Math.round((min + (h % (max - min))) / 100) * 100 - 1;
  const discount = 10 + (h >>> 8) % 51; // 10–60 %
  const selling = Math.max(99, Math.round((mrp * (100 - discount)) / 100 / 10) * 10 - 1);
  const stock = (h >>> 16) % 9 === 0 ? 0 : 5 + ((h >>> 20) % 46);
  return { mrp: mrp.toFixed(2), sellingPrice: Math.min(selling, mrp).toFixed(2), stock };
}

const catalogue = [];
let bytes = 0;
for (const [folderName, category, label, range] of CATEGORIES) {
  const folder = join(source, folderName);
  const picks =
    category === "shoes"
      ? SHOES.map(([name, brand, files]) => [name, files, brand])
      : spread(groupByProduct(folder), PRODUCTS_PER_CATEGORY).map(([name, files]) => [name, files, name.split(/\s+/)[0]]);
  for (const [name, files, brand] of picks) {
    const images = [];
    for (const file of files.slice(0, IMAGES_PER_PRODUCT)) {
      const from = join(folder, file);
      if (!isUsable(from)) continue;
      const target = `${category}/${slug(basename(file, extname(file)))}${extname(file).toLowerCase()}`;
      mkdirSync(join(out, "images", category), { recursive: true });
      copyFileSync(from, join(out, "images", target));
      bytes += statSync(from).size;
      images.push(target);
    }
    if (images.length === 0) continue;
    catalogue.push({
      name,
      brand,
      category,
      ...price(name, range),
      description: `Demo listing for ${name}.\nCategory: ${label}. Prices and stock are sample data, not a real offer.`,
      images,
    });
  }
}

writeFileSync(
  join(out, "catalog.json"),
  JSON.stringify(
    {
      note: "Demo catalogue generated by tools/pick-seed.mjs from v1's bundled photos. Prices and stock are made up.",
      products: catalogue,
    },
    null,
    2,
  ) + "\n",
);
console.log(`${catalogue.length} products, ${(bytes / 1024 / 1024).toFixed(1)} MB of images → ${out}`);
