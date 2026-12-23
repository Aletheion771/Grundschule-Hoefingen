import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'www');

// Die App-Logik liegt wartbar in Funktionsbereichen. Für Browser und Capacitor
// wird sie in ihrer ursprünglichen Reihenfolge zu einer Datei zusammengefügt.
const appSources = [
  'app/00-ci-assets.js',
  'app/01-favorites.js',
  'app/02-data-cache.js',
  'app/03-news.js',
  'app/04-calendar.js',
  'app/05-navigation.js',
  'app/06-settings.js',
  'app/07-app-state.js',
  'app/08-school-info.js',
  'app/09-analytics.js',
  'app/10-search.js',
  'app/11-memory.js',
  'app/12-pacman.js'
];
const appBundle = (await Promise.all(appSources.map(file => readFile(path.join(root, file), 'utf8')))).join('');
await writeFile(path.join(root, 'app.js'), appBundle, 'utf8');
const excluded = new Set([
  '.git', 'android', 'ios', 'node_modules', 'scripts', 'www',
  'package.json', 'package-lock.json', 'capacitor.config.ts', 'push-entry.js', '.gitignore', 'app'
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
