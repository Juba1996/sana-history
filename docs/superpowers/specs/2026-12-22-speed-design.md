# Speed: the first page in about 3 seconds on a slow phone

Measured before (live site, slow 4G 1.6 Mbit/s, 150 ms, 4x CPU, 390 px): first paint 9.3 s, home drawn 10.1 s, hero picture 16.7 s,
loaded 17.8 s; 40 style files, 94 scripts (1.4 MB on the wire), 1.5 MB of pictures. Second visit: 5.5 s.

## What costs the time
1. locales/*.js: about 2 MB of translations for both languages, downloaded even when the page is in Kazakh.
2. 134 separate files, not minified, revalidated on every visit.
3. Pictures: 13 at once, several of them far below the fold, all at desktop size.

## Approach (chosen)
The source stays as it is: index.html lists every original file in its order (tests/preservation). `scripts/bundle.mjs` changes only `dist/`:
- `site.<hash>.css`: all styles, in order, minified;
- `b/core.<hash>.js`: what the home, path, section and people pages need;
- `b/later.<hash>.js`: scripts marked `data-later` in index.html; fetched after the home page is drawn, or at once when another page is opened;
- `b/<lang>.<hash>.js` and `b/<lang>-more.<hash>.js`: the dictionary of one language: short lines and the lines of the home page first, the rest with `later`;
- `_headers`: `/b/*` and `/site.*` are kept by the browser for a year (the name changes with the content), pictures for a day.
`later.js` (window.SANA_LATER) knows what has arrived. Without a build (source served as is) everything is there from the start.
Small copies of the home pictures (`assets/sm`, made by scripts/small-pictures.py) are used on screens up to 820 px.

Considered and rejected: one bundle for everything (still 650 KB before the first draw); a framework or modules (rewrites preserved files);
a service worker (a stale site after every deploy is worse than the gain).

## Must hold
- No feature is lost: a page that needs later files waits for them with a visible line, and a failed download offers a retry.
- An old tab after a deploy: its file is gone, so the page reloads itself once.
- The daily homework card is planned only when the ЕНТ questions are there (it would otherwise store a plan without them).
