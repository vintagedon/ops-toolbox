import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
function files(path) { return readdirSync(path, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(join(path, entry.name)) : [join(path, entry.name)]); }
describe('semantic palette migration', () => {
  it('does not leave fixed black or white utility colors in the source', () => {
    const failures = files('src')
      .filter(path => /\.(jsx?|css)$/.test(path))
      .flatMap(path => readFileSync(path, 'utf8').split('\n').flatMap((line, index) => /(text|bg|border|ring)-(black|white)/.test(line) ? [`${path}:${index + 1}`] : []));
    expect(failures).toEqual([]);
  });
});
