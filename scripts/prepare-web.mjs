import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'www');
const excluded = new Set([
  '.git', 'android', 'ios', 'node_modules', 'scripts', 'www',
  'package.json', 'package-lock.json', 'capacitor.config.ts', 'push-entry.js', '.gitignore'
]);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const entry of await readdir(root, { withFileTypes: true })) {
  if (excluded.has(entry.name)) continue;
  await cp(path.join(root, entry.name), path.join(output, entry.name), { recursive: true });
}

// Native Push-Komponente als kleines Bundle bereitstellen.
const { build } = await import('esbuild');
await build({ entryPoints: [path.join(root, 'push-entry.js')], bundle: true, platform: 'browser', target: ['es2020'], format: 'iife', outfile: path.join(output, 'push.js') });

console.log('Web-App und Push-Komponente für Capacitor vorbereitet: www/');
