// Crisp bespoke QR Studio app icons (warm ivory QR finder emblem on deep studio pine).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function isInsideRoundedRect(px, py, x0, y0, x1, y1, r) {
  const cx = Math.max(x0 + r, Math.min(x1 - r, px));
  const cy = Math.max(y0 + r, Math.min(y1 - r, py));
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}

// 9x9 stylized geometric QR mark centered cleanly inside the icon.
const grid = 9;
const darkCells = new Set([
  // Top-left finder (0..2, 0..2) drawn specially below; here add crisp studio modules
  '4,0', '6,0', '7,0', '8,0',
  '4,1', '8,1',
  '4,2', '6,2', '8,2',
  '0,4', '1,4', '3,4', '4,4', '6,4', '7,4',
  '2,5', '5,5', '8,5',
  '4,6', '5,6', '7,6', '8,6',
  '4,7', '6,7',
  '4,8', '6,8', '7,8', '8,8'
]);

function drawPixel(u, v) {
  // Normalized coordinates inside icon [0..1]
  const pad = 0.16;
  const span = 1 - pad * 2;
  const gx = (u - pad) / span * grid;
  const gy = (v - pad) / span * grid;
  if (gx < 0 || gy < 0 || gx > grid || gy > grid) return false;

  // Stylized three 3x3 finder blocks (TL, TR, BL) with crisp rounded outer & inner rings
  const finders = [[0, 0], [6, 0], [0, 6]];
  for (const [fx, fy] of finders) {
    if (gx >= fx && gx <= fx + 3 && gy >= fy && gy <= fy + 3) {
      const lx = gx - fx;
      const ly = gy - fy;
      const inOuter = isInsideRoundedRect(lx, ly, 0, 0, 3, 3, 0.55);
      const inCut = isInsideRoundedRect(lx, ly, 0.55, 0.55, 2.45, 2.45, 0.3);
      const inCore = isInsideRoundedRect(lx, ly, 1.0, 1.0, 2.0, 2.0, 0.25);
      return (inOuter && !inCut) || inCore;
    }
  }

  // Remaining studio modules in bottom-right / bridge
  const col = Math.floor(gx);
  const row = Math.floor(gy);
  if (darkCells.has(col + ',' + row)) {
    const lx = gx - col;
    const ly = gy - row;
    return isInsideRoundedRect(lx, ly, 0.1, 0.1, 0.9, 0.9, 0.22);
  }
  return false;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const bg = [0x1f, 0x4d, 0x3f];
  const fg = [0xf5, 0xf3, 0xec];
  // 2x2 supersampling for crisp anti-aliased edges
  const offsets = [0.25, 0.75];
  for (let y = 0; y < n; y++) {
    const rowStart = y * (n * 3 + 1) + 1;
    for (let x = 0; x < n; x++) {
      let hits = 0;
      for (const oy of offsets) {
        for (const ox of offsets) {
          if (drawPixel((x + ox) / n, (y + oy) / n)) hits++;
        }
      }
      const t = hits / 4;
      const r = Math.round(bg[0] + (fg[0] - bg[0]) * t);
      const g = Math.round(bg[1] + (fg[1] - bg[1]) * t);
      const b = Math.round(bg[2] + (fg[2] - bg[2]) * t);
      const idx = rowStart + x * 3;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated QR Studio icons (180, 192, 512)');
