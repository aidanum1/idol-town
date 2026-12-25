// Poly Haven 1K JPG sets, unpacked locally as <asset>-Diffuse.jpg,
// <asset>-nor_gl.jpg and <asset>-Rough.jpg. See referanslar.md.
// node dev/pack-fabrics.mjs <input directory> (requires ffmpeg on PATH)
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';

const ids = ['knitted_fleece', 'denim_fabric_04', 'poly_wool_herringbone', 'cotton_jersey', 'crepe_satin'];
const size = 256,
  overlap = 12,
  span = size + overlap;
const output = Buffer.alloc(ids.length * size * size * 4);
const read = (id, channel) =>
  execFileSync(
    'ffmpeg',
    [
      '-loglevel',
      'fatal',
      '-i',
      join(process.argv[2], id + '-' + channel + '.jpg'),
      '-vf',
      'crop=' + span + ':' + span,
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgb24',
      '-',
    ],
    { maxBuffer: 1024 * 1024 }
  );

for (const [layer, id] of ids.entries()) {
  const maps = ['Diffuse', 'nor_gl', 'Rough'].map((c) => read(id, c));
  const avg = (a, b) => a + b;
  const samples = Array.from({ length: span * span }, (_, i) => {
    const j = i * 3;
    return [maps[1][j], maps[1][j + 1], 0.2126 * maps[0][j] + 0.7152 * maps[0][j + 1] + 0.0722 * maps[0][j + 2], maps[2][j]];
  });
  const mean = samples.map((p) => p[2]).reduce(avg) / samples.length;
  const rms = Math.sqrt(samples.map((p) => (p[2] - mean) ** 2).reduce(avg) / samples.length);
  console.log(id, { mean, rms });
  // RG = tangent normal, B = normalized yarn luminance, A = roughness.
  // Overlap neighboring repeats to prevent a visible join in mip levels.
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = Math.min(1, (x + 0.5) / overlap),
        v = Math.min(1, (y + 0.5) / overlap);
      const row = y * span + x;
      for (let c = 0; c < 4; c++) {
        const get = (i) => samples[i]?.[c] ?? 0;
        const mix = (p) => get(p) * u + get(p + size) * (1 - u);
        const value = mix(row) * v + mix(row + span * size) * (1 - v);
        output[((layer * size + size - 1 - y) * size + x) * 4 + c] = Math.max(
          0,
          Math.min(255, Math.round(c === 2 ? 128 + ((value - mean) * 40) / rms : value))
        );
      }
    }
}
const dst = new URL('../assets/', import.meta.url);
mkdirSync(dst, { recursive: true });
writeFileSync(new URL('fabrics.bin', dst), output);
