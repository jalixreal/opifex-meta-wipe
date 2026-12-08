#!/usr/bin/env node
const fs = require("fs");
const path = require("path");

function cleanPng(buf) {
  const sig = buf.subarray(0, 8);
  const out = [sig];
  const removed = [];
  let off = 8;
  const STRIP = new Set(["tEXt", "zTXt", "iTXt", "eXIf", "tIME"]);
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.subarray(off + 4, off + 8).toString("ascii");
    const chunkEnd = off + 12 + len;
    if (STRIP.has(type)) removed.push(type);
    else out.push(buf.subarray(off, chunkEnd));
    off = chunkEnd;
  }
  return { buffer: Buffer.concat(out), removed };
}

function cleanJpeg(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error("Geçersiz JPEG");
  const out = [buf.subarray(0, 2)];
  const removed = [];
  let off = 2;
  while (off < buf.length) {
    if (buf[off] !== 0xff) { out.push(buf.subarray(off)); break; }
    const marker = buf[off + 1];
    if (marker === 0xda || marker === 0xd9) { out.push(buf.subarray(off)); break; }
    const len = buf.readUInt16BE(off + 2);
    const end = off + 2 + len;
    if ((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe) {
      removed.push(`0xFF${marker.toString(16).toUpperCase()}`);
    } else {
      out.push(buf.subarray(off, end));
    }
    off = end;
  }
  return { buffer: Buffer.concat(out), removed };
}

function main() {
  console.log("\x1b[95m  OPİFEX META WIPE — Görsel Metadata & EXIF Temizleyici\x1b[0m\n");
  const src = process.argv[2];
  if (!src || src === "--help") {
    console.log("  Kullanım: node opifex_meta_wipe.js <gorsel.jpg|png> [cikti]");
    return;
  }
  const buf = fs.readFileSync(src);
  const ext = path.extname(src).toLowerCase();
  const res = ext === ".png" ? cleanPng(buf) : cleanJpeg(buf);
  const outPath = process.argv[3] || src.replace(/(\.[^.]+)$/, "_clean$1");
  fs.writeFileSync(outPath, res.buffer);
  console.log(`  [*] Kaldırılan bloklar: ${res.removed.length ? res.removed.join(", ") : "Yok (zaten temiz)"}`);
  console.log(`\x1b[92m  [✓] Kaydedildi: ${outPath}\x1b[0m\n`);
}
main();
