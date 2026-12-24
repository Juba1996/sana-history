'use strict';
/* The painting of every level: [picture in assets, where its middle is (x, y from 0 to 1)]. A level's sketch is assets/sketch/<level>.webp,
   made from the same cut by scripts/sketches.py.
   Every level has its own; three scenes come once more in another hand (home-*). */
window.SANA_PAINTINGS = {
  ancient: ['era-ancient', .5, .5], turkic: ['era-turkic', .5, .5], medieval: ['era-medieval', .5, .5], 'khanate-era': ['era-khanate', .5, .5],
  imperial: ['era-imperial', .5, .5], modern: ['era-soviet', .5, .5], republic: ['era-modern', .5, .5],
  'reading-monuments': ['history', .5, .3], 'reading-archives': ['home-night', .7, .5],
  customs: ['traditions', .5, .55], celebrations: ['auyl-panorama', .62, .5], 'culture-life': ['life', .5, .35], 'culture-music': ['music', .5, .5],
  'culture-sport': ['sport', .5, .45], 'culture-language': ['language', .5, .5], 'culture-people': ['people', .5, .3], 'culture-architecture': ['architecture', .5, .4],
  'village-voices': ['home-lessons', .5, .5], 'craft-and-towns': ['home-cities', .5, .5], 'masters-and-music': ['hero', .93, .5], 'games-and-skill': ['home-games', .5, .45]
};
