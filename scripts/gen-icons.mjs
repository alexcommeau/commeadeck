// Generates the PWA icons (a 3x2 grid of rounded "deck keys") without any image library.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const BG = [14, 15, 19];
const KEYS = [[124, 92, 255], [229, 72, 77], [48, 164, 108], [38, 41, 51], [124, 92, 255], [38, 41, 51]];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

function icon(size) {
  const pad = size * 0.2; // keeps keys inside the maskable safe zone
  const gap = size * 0.05;
  const cols = 3, rows = 2;
  const kw = (size - 2 * pad - gap * (cols - 1)) / cols;
  const kh = kw;
  const top = (size - (rows * kh + gap)) / 2;
  const r = kw * 0.22;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let color = BG;
      for (let i = 0; i < 6; i++) {
        const x0 = pad + (i % cols) * (kw + gap), y0 = top + Math.floor(i / cols) * (kh + gap);
        const dx = Math.max(x0 + r - x, 0, x - (x0 + kw - r));
        const dy = Math.max(y0 + r - y, 0, y - (y0 + kh - r));
        if (x >= x0 && x < x0 + kw && y >= y0 && y < y0 + kh && dx * dx + dy * dy <= r * r) color = KEYS[i];
      }
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = color[0]; raw[o + 1] = color[1]; raw[o + 2] = color[2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [180, 192, 512]) writeFileSync(new URL(`../public/icons/icon-${size}.png`, import.meta.url), icon(size));
console.log('Icons written to public/icons');
