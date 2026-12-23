import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sources = [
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
const [bundle, ...parts] = await Promise.all([
  readFile(path.join(root, 'app.js'), 'utf8'),
  ...sources.map(file => readFile(path.join(root, file), 'utf8'))
]);
const expected = parts.join('');
if (bundle !== expected) {
  console.error('app.js ist nicht synchron mit den JavaScript-Modulen in app/.');
  process.exitCode = 1;
} else {
  console.log(`JavaScript-Bundle synchron: ${sources.length} Module geprüft.`);
}
