# One look for every page

**Why.** The new home page (night sky, Cormorant and Manrope, torn paper, gold buttons) looked like a different site from the 40 older pages, drawn in dark teal.

**Chosen way.** One new file, `theme.css`, holds what all pages share: fonts, sky, header, footer, tab bar, buttons and the two torn papers. The older style files are protected originals and stay as they are; the build recolours them (`scripts/night.mjs`): teal and olive become night blue, greens, reds and golds keep their meaning, small headings in capitals become ordinary words.
Rejected: rewriting 38 style files by hand (they are protected and it would take weeks), and a CSS filter over the page (it would spoil photos and maps).

**Rules**
- Cream paper: where one reads and answers (lesson, questions, ENT, homework, a person's story, privacy). Blue paper: what stands beside it (levels, rewards, class code). Everything else: night-blue panels.
- A new block on cream goes to the list in `theme.css` and to `onPaper` in `scripts/bundle.mjs`; the build then makes its fields light and its words dark. `.btn`, `.unit-cover` and `.book-cover` are left alone.
- On a phone the torn edge takes the page margin, so the words keep their width. On a tablet the lesson takes the full width and the side blocks go below.
- Contrast at least 4.5 (3 for large words), nothing wider than the screen: `tests/theme-ui.test.mjs`.

**Also in this change.** The machine translation of all 100 people's roles and dates, the horse, the collection and the workshop was corrected in Russian and English (`tests/translation-words.test.mjs` keeps the worst mistakes out). The rest of the machine-translated texts still needs an editor.
