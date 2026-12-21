import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'www');
const excluded = new Set([
  '.git',
  'android',
  'ios',
  'node_modules',
  'scripts',
  'www',
  'package.json',
  'package-lock.json',
  'capacitor.config.ts',
  '.gitignore'
]);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const entry of await readdir(root, { withFileTypes: true })) {
  if (excluded.has(entry.name)) continue;
  const source = path.join(root, entry.name);
  const destination = path.join(output, entry.name);
  await cp(source, destination, { recursive: true });
}

console.log('Web-App für Capacitor vorbereitet: www/');
