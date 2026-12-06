/**
 * @file editionManifest.js
 * @description Validated build-time edition admission using the shared registry contract.
 * @license MIT
 */
import {getCategoryRoutes, isLocalOnly, validateToolEntries} from './toolFilters.js';

/** Select before bundling; excluded routes contain no connected tool descriptions or imports. */
export function selectEdition(entries, edition = 'full') {
  if (!['full', 'airgap'].includes(edition)) throw new TypeError(`Unknown edition: ${edition}`);
  validateToolEntries(entries);
  const selected = edition === 'airgap' ? entries.filter(isLocalOnly) : [...entries];
  const admitted = new Set(selected.map(tool => tool.id));
  return {
    edition,
    entries: selected,
    excludedRoutes: entries.filter(tool => !admitted.has(tool.id)).map(({path}) => ({path, state: 'edition-unavailable'})),
    categories: getCategoryRoutes(selected),
    localCount: selected.filter(isLocalOnly).length,
  };
}
