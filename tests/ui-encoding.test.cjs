const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const sourceRoot = path.join(root, 'src');
const suspectPatterns = [
  /â[\u0080-\u00ff]/u,
  /Ã[\u0080-\u00ff]/u,
  /Â[\u0080-\u00ff]/u,
  /ï¿½/u,
  /ðŸ/u,
  /[\u0080-\u009f]/u,
];

function collectSourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(fullPath);
    return /\.(?:ts|tsx|css|html)$/.test(entry.name) ? [fullPath] : [];
  });
}

for (const file of collectSourceFiles(sourceRoot)) {
  const source = fs.readFileSync(file, 'utf8');
  for (const pattern of suspectPatterns) {
    assert.equal(pattern.test(source), false,
      'Possible UTF-8 mojibake in ' + path.relative(root, file) + ': ' + pattern);
  }
}

const searchView = fs.readFileSync(path.join(sourceRoot, 'components/SearchScraperView.tsx'), 'utf8');
const appView = fs.readFileSync(path.join(sourceRoot, 'App.tsx'), 'utf8');

assert.match(searchView, /mn-source-tab-check["'][^>]*>✓<\/span>/,
  'The selected source tab must display a correctly encoded check mark.');
assert.match(searchView, /Download started! 🚀/,
  'Download notifications must preserve their UTF-8 rocket glyph.');
assert.match(searchView, /Loading games…/,
  'Loading labels must use a correctly encoded ellipsis.');
assert.match(appView, /GAME AGGREGATOR • ZONEX/,
  'The startup splash label must preserve its UTF-8 separator.');

console.log('UI encoding tests passed: source UI files contain no known UTF-8 mojibake and key glyphs render as intended.');
