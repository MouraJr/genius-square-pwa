import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const CRC_TABLE = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

function crc32(buf) {
  let c = -1;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(size, pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    pixels.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function hex(color) {
  return [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
}

function inRoundedRect(x, y, rx, ry, w, h, r) {
  if (x < rx || x >= rx + w || y < ry || y >= ry + h) return false;
  const cx = Math.max(rx + r - x, x - (rx + w - 1 - r), 0);
  const cy = Math.max(ry + r - y, y - (ry + h - 1 - r), 0);
  return cx * cx + cy * cy <= r * r;
}

function draw(size, { padding, corner }) {
  const px = Buffer.alloc(size * size * 4);
  const bg = hex('#0f172a');
  const squares = [
    { color: hex('#ef4444'), gx: 0, gy: 0 },
    { color: hex('#3b82f6'), gx: 1, gy: 0 },
    { color: hex('#eab308'), gx: 0, gy: 1 },
    { color: hex('#22c55e'), gx: 1, gy: 1 },
  ];
  const inner = size - 2 * padding;
  const gap = Math.round(inner * 0.09);
  const cell = Math.floor((inner - gap) / 2);
  const blockR = Math.round(cell * 0.22);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      let [r, g, b, a] = [0, 0, 0, 0];
      if (inRoundedRect(x, y, 0, 0, size, size, corner)) [r, g, b, a] = [...bg, 255];
      const total = cell * 2 + gap;
      const ox = padding + Math.floor((inner - total) / 2);
      const oy = padding + Math.floor((inner - total) / 2);
      for (const sq of squares) {
        const sx = ox + sq.gx * (cell + gap);
        const sy = oy + sq.gy * (cell + gap);
        if (inRoundedRect(x, y, sx, sy, cell, cell, blockR)) [r, g, b, a] = [...sq.color, 255];
      }
      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = b;
      px[i + 3] = a;
    }
  }
  return encodePNG(size, px);
}

const iconsDir = join(root, 'icons');
mkdirSync(iconsDir, { recursive: true });
writeFileSync(join(iconsDir, 'icon-192.png'), draw(192, { padding: 20, corner: 36 }));
writeFileSync(join(iconsDir, 'icon-512.png'), draw(512, { padding: 52, corner: 96 }));
writeFileSync(join(iconsDir, 'icon-maskable-192.png'), draw(192, { padding: 38, corner: 38 }));
writeFileSync(join(iconsDir, 'icon-maskable-512.png'), draw(512, { padding: 102, corner: 102 }));
console.log('icons written to', iconsDir);
