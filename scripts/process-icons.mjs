// Extracts the DeepSeek whale icon from resources/source and prepares resources:
//   - resources/icon.png      (256px whale, from DSH.ico's BMP entry)
//   - resources/tray/icon.png (256px white whale for the tray)
//   - resources/icon.ico      (copied from DSH.ico for electron-builder)
import { deflateSync } from 'node:zlib';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'resources', 'source');

// --- PNG encoding ---------------------------------------------------------
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}
function encodePng(width, height, rgba) {
  const raw = Buffer.alloc(height * (width * 4 + 1));
  let o = 0;
  for (let y = 0; y < height; y++) {
    raw[o++] = 0; // filter none
    rgba.copy(raw, o, y * width * 4, (y + 1) * width * 4);
    o += width * 4;
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// --- Parse ICO (single 256x256 BMP/DIB entry) -----------------------------
const ico = readFileSync(join(srcDir, 'DSH.ico'));
const entryOffset = 22;
const headerSize = ico.readUInt32LE(entryOffset);
const width = ico.readUInt32LE(entryOffset + 4);
const storedHeight = ico.readUInt32LE(entryOffset + 8);
const bitCount = ico.readUInt16LE(entryOffset + 14);
const height = storedHeight === width * 2 ? storedHeight / 2 : storedHeight;

console.log(`ICO: ${width}x${height} bpp=${bitCount} headerSize=${headerSize}`);

const pixelOffset = entryOffset + headerSize;
const rgba = Buffer.alloc(width * height * 4);
for (let row = 0; row < height; row++) {
  const srcRow = height - 1 - row; // BMP is bottom-up
  for (let x = 0; x < width; x++) {
    const si = pixelOffset + srcRow * width * 4 + x * 4;
    const di = row * width * 4 + x * 4;
    // BGRA -> RGBA
    rgba[di] = ico[si + 2];
    rgba[di + 1] = ico[si + 1];
    rgba[di + 2] = ico[si];
    rgba[di + 3] = ico[si + 3];
  }
}

// White-tinted variant for the tray (visible on the dark taskbar).
const rgbaWhite = Buffer.from(rgba);
for (let i = 0; i < rgbaWhite.length; i += 4) {
  if (rgbaWhite[i + 3] > 0) {
    rgbaWhite[i] = 0xff;
    rgbaWhite[i + 1] = 0xff;
    rgbaWhite[i + 2] = 0xff;
  }
}

const png = encodePng(width, height, rgba);
const pngWhite = encodePng(width, height, rgbaWhite);
mkdirSync(join(root, 'resources', 'tray'), { recursive: true });
writeFileSync(join(root, 'resources', 'icon.png'), png);
writeFileSync(join(root, 'resources', 'tray', 'icon.png'), pngWhite);
copyFileSync(join(srcDir, 'DSH.ico'), join(root, 'resources', 'icon.ico'));
console.log('wrote resources/icon.png (whale), resources/tray/icon.png (white whale), resources/icon.ico');

// --- Extract SVG path `d` -------------------------------------------------
const svg = readFileSync(join(srcDir, '_favicon.svg'), 'utf8');
const m = svg.match(/\sd="([^"]+)"/);
if (m) {
  writeFileSync(join(root, 'resources', 'whale-path.txt'), m[1]);
  console.log('whale path length:', m[1].length);
} else {
  console.error('could not extract whale path');
}
