/**
 * @file toolFilters.js
 * @description Pure discovery and category routes for a supplied, selected registry.
 * @license MIT
 */

const PROCESSING_MODES = new Set(['local', 'remote', 'hybrid']);

function validateCapability(tool) {
  if (!PROCESSING_MODES.has(tool.processingMode) || typeof tool.offlineCapable !== 'boolean') {
    throw new TypeError(`Invalid capability metadata for ${tool.id ?? 'tool'}`);
  }
}

/** Local processing and disconnected operation are independent declarations. */
export function isLocalOnly(tool) {
  validateCapability(tool);
  return tool.processingMode === 'local' && tool.offlineCapable === true;
}

function categorySlug(category) {
  if (typeof category !== 'string') throw new TypeError('Invalid category');
  const slug = category.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!slug) throw new TypeError('Category must produce a nonempty URL slug');
  return slug;
}

/** Fail closed on malformed metadata or competing route ownership. */
export function validateToolEntries(entries) {
  const ids = new Set();
  const paths = new Set();
  const categories = new Map();
  for (const tool of entries) {
    validateCapability(tool);
    if (typeof tool.id !== 'string' || !tool.id || typeof tool.path !== 'string' || !tool.path) {
      throw new TypeError('Tool ID and path must be nonempty strings');
    }
    for (const field of ['name', 'description']) {
      if (typeof tool[field] !== 'string' || !tool[field].trim()) {
        throw new TypeError(`Tool ${field} must be a nonempty string`);
      }
    }
    const path = tool.path.replace(/^\/+/, '');
    if (path === 'category' || path.startsWith('category/')) {
      throw new TypeError(`Reserved category route: ${tool.path}`);
    }
    if (tool.path.startsWith('.') || ['/', '\\', '?', '#', '%'].some(character => tool.path.includes(character)) || tool.path === 'about') {
      throw new TypeError(`Invalid or reserved tool path: ${tool.path}`);
    }
    if (ids.has(tool.id) || paths.has(path)) throw new TypeError(`Duplicate tool ID or path: ${tool.id}`);
    ids.add(tool.id);
    paths.add(path);
    const slug = categorySlug(tool.category);
    if (categories.has(slug) && categories.get(slug) !== tool.category) {
      throw new TypeError(`Category URL collision: ${tool.category}`);
    }
    categories.set(slug, tool.category);
  }
  return entries;
}

/** AND-composed discovery; stable registry order, with no mutation or sorting. */
export function filterTools(entries, { query = '', category = '', localOnly = false } = {}) {
  validateToolEntries(entries);
  const needle = query.trim().toLowerCase();
  return entries.filter(tool =>
    (!category || tool.category === category) &&
    (!localOnly || isLocalOnly(tool)) &&
    (!needle || [tool.name, tool.description, tool.category].some(value => value.toLowerCase().includes(needle)))
  );
}

/** Ordered category routes derived only from the supplied registry. */
export function getCategoryRoutes(entries) {
  validateToolEntries(entries);
  return [...new Set(entries.map(tool => tool.category))].map(category => {
    const slug = categorySlug(category);
    return { category, slug, path: `/category/${slug}` };
  });
}
