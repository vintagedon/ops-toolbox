/**
 * @file asciiBanner.js
 * @description ASCII art text banner generation via the figlet library
 * @author vintagedon
 * @license MIT
 * @see https://github.com/radioastronomyio/ops-toolbox
 */

import figlet from 'figlet/browser';

// Only these font modules ship. Literal imports let Vite split each font into
// a local lazy chunk, without figlet fetching .flf files at runtime.
const fontLoaders = {
  Standard: () => import('figlet/importable-fonts/Standard.js'),
  Big: () => import('figlet/importable-fonts/Big.js'),
  Slant: () => import('figlet/importable-fonts/Slant.js'),
  Banner: () => import('figlet/importable-fonts/Banner.js'),
  Block: () => import('figlet/importable-fonts/Block.js'),
  Doom: () => import('figlet/importable-fonts/Doom.js'),
};
const fontLoads = new Map();
figlet.defaults({ fetchFontIfMissing: false });

/** Returns the bundled font menu without exposing mutable shared state. */
export function getAvailableFonts() {
  return Object.keys(fontLoaders);
}

/** Share pending registrations; a failed load remains retryable. */
function loadFont(font) {
  if (!Object.hasOwn(fontLoaders, font)) {
    return Promise.reject(new Error(`Unsupported banner font: ${font}`));
  }
  if (!fontLoads.has(font)) {
    const pending = fontLoaders[font]()
      .then(module => { figlet.parseFont(font, module.default); })
      .catch(error => {
        fontLoads.delete(font);
        throw error;
      });
    fontLoads.set(font, pending);
  }
  return fontLoads.get(font);
}

export async function generateBanner(text, font = 'Standard', options = {}) {
  await loadFont(font);
  return new Promise((resolve, reject) => {
    const { width = 80, horizontalLayout = 'default' } = options;
    figlet.text(text || '', { font, width, horizontalLayout }, (err, result) => {
      if (err) reject(err);
      else resolve(result || '');
    });
  });
}
