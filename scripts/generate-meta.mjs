/**
 * @file generate-meta.mjs
 * @description Registry-derived sitemap and llms metadata, including category routes.
 * @author vintagedon
 * @license MIT
 */
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toolRegistry } from '../src/lib/toolRegistry.js';
import { getCategoryRoutes, isLocalOnly } from '../src/lib/toolFilters.js';
const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const ORIGIN = 'https://opstoolbox.dev';
const xmlEscape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
/** Write metadata for the supplied selected entries; no prior build needed by fixture tests. */
export function generateMeta({dist=DIST, entries=toolRegistry}={}){
  const categories=getCategoryRoutes(entries);
  const paths=['/',...entries.map(t=>`/${t.path}`),...categories.map(t=>t.path),'/about'];
  const urls=paths.map(path=>`  <url>\n    <loc>${xmlEscape(ORIGIN+path)}</loc>\n  </url>`).join('\n');
  writeFileSync(join(dist,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  const localCount=entries.filter(isLocalOnly).length;
  const text=`# Ops Toolbox

> ${entries.length} tool${entries.length===1?'':'s'} for IT operations and development. ${localCount} support${localCount===1?'s':''} local, disconnected processing. Check each tool's capabilities before use.

## Tools

${entries.map(t=>`- [${t.name}](${ORIGIN}/${t.path}): ${t.description}`).join('\n')}

## Categories

${categories.map(c=>`- [${c.category}](${ORIGIN}${c.path})`).join('\n')}

## Links

- [About Ops Toolbox](${ORIGIN}/about): Processing capabilities, privacy and self-hosting.
- [GitHub Repository](https://github.com/vintagedon/ops-toolbox)
`;
  writeFileSync(join(dist,'llms.txt'),text);
  return paths.length;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 console.log(`generate-meta: wrote sitemap.xml (${generateMeta()} <loc> entries) and llms.txt to dist/`);
}
