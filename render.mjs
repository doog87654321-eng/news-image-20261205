// Render news.html to a 1024x1024 entry.png with the local headless Chromium.
// Run from this folder:  node render.mjs [output-path]
// The output defaults to entry.png in this folder. Exits non-zero when the
// PNG is missing, larger than 1 MiB, or not 1024x1024.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const target = resolve(process.argv[2] || join(here, 'entry.png'));
const page = join(here, 'news.html');
const chrome = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux/chrome';
const MAX_BYTES = 1048576;

if (!existsSync(chrome)) {
  throw new Error('headless Chromium not found at ' + chrome);
}
if (!existsSync(page)) {
  throw new Error('news.html not found at ' + page);
}

execFileSync(
  chrome,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--window-size=1024,1024',
    `--screenshot=${target}`,
    `file://${page}`,
  ],
  { stdio: 'inherit' },
);

// A PNG starts with an 8-byte signature, then a 25-byte IHDR chunk whose
// width and height sit at bytes 16..23 as big-endian uint32s.
const bytes = readFileSync(target);
if (bytes.length < 33 || bytes[0] !== 0x89 || bytes[1] !== 0x50) {
  throw new Error('output is not a PNG: ' + target);
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
const size = statSync(target).size;
console.log(`rendered ${target}: ${width}x${height}, ${size} bytes`);
if (width !== 1024 || height !== 1024) {
  throw new Error(`expected 1024x1024, got ${width}x${height}`);
}
if (size > MAX_BYTES) {
  throw new Error(`PNG is ${size} bytes, over the 1 MiB limit`);
}
console.log('OK: 1024x1024 and within 1 MiB');
