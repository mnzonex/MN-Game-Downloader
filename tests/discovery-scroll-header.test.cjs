const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const view = fs.readFileSync(path.join(root, 'src/components/SearchScraperView.tsx'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src/index.css'), 'utf8');

assert.match(view, /className="mn-browser-feed" ref=\{browserFeedRef\} onScroll=\{handleBrowserFeedScroll\}/,
  'The catalog feed must own scroll-direction tracking.');
assert.match(view, /ref=\{discoverToolbarRef\}[\s\S]*?mn-browser-toolbar\$\{isDiscoverToolbarHidden/,
  'The Discover heading, search, and category filters must be inside the collapsible toolbar.');
assert.match(view, /inert=\{isDiscoverToolbarHidden\}/,
  'Hidden search and category controls must not remain keyboard-focusable.');
assert.match(view, /mn-source-switcher-sticky\$\{isDiscoverToolbarHidden/,
  'The source tabs must remain in a separate sticky row.');
assert.match(view, /top: isDiscoverToolbarHidden \? 0 : discoverToolbarHeight/,
  'The sticky source row must sit below the header when shown and at the top when hidden.');
assert.match(view, /if \(currentTop <= 10\)[\s\S]*?setIsDiscoverToolbarHidden\(false\)[\s\S]*?else if \(delta >= 6\)[\s\S]*?setIsDiscoverToolbarHidden\(true\)[\s\S]*?else if \(delta <= -6\)[\s\S]*?setIsDiscoverToolbarHidden\(false\)/,
  'Scrolling down hides the toolbar, scrolling up reveals it, and the top restores it.');
assert.match(view, /browserFeedRef\.current\?\.scrollTo\(\{ top: 0, behavior: 'auto' \}\)/,
  'Switching providers returns the user to the top with the Discover controls visible.');

assert.match(css, /\.mn-browser-toolbar\s*\{[^}]*position:\s*sticky;[^}]*top:\s*0;/,
  'The Discover toolbar must participate in sticky-header positioning.');
assert.match(css, /\.mn-browser-toolbar\.is-hidden\s*\{[^}]*transform:\s*translateY\(calc\(-100% - 1px\)\)/,
  'The Discover toolbar must slide fully out of view when hidden.');
assert.match(css, /\.mn-source-switcher-sticky\s*\{[^}]*position:\s*sticky;/,
  'Provider tabs must remain sticky while scrolling.');
assert.match(css, /\.mn-source-switcher-sticky\.is-compact \.mn-source-switcher-heading\s*\{\s*display:\s*none;/,
  'The sticky row must compact to the source tabs alone when the Discover toolbar is hidden.');
assert.match(css, /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.mn-browser-toolbar,[\s\S]*?transition:\s*none;/,
  'The scroll animation must respect reduced-motion preferences.');

console.log('Discovery scroll-header tests passed: source tabs remain pinned while the Discover, search and category toolbar hides on downward scroll and returns on upward scroll.');
