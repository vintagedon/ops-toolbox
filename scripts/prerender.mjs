/**
 * @file prerender.mjs
 * @description Static route metadata from the selected registry, without runtime requests.
 * @author vintagedon
 * @license MIT
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toolRegistry } from '../src/lib/toolRegistry.js';
import { getCategoryRoutes, isLocalOnly } from '../src/lib/toolFilters.js';
const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const ORIGIN = 'https://opstoolbox.dev';
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function renderRoute(shell, {title, description, path}) {
  const url = `${ORIGIN}${path}`;
  const meta = [
    ['property','og:type','website'],['property','og:site_name','Ops Toolbox'],
    ['property','og:title',title],['property','og:description',description],
    ['property','og:url',url],['property','og:image',`${ORIGIN}/og.png`],
    ['name','twitter:card','summary_large_image'],['name','twitter:title',title],
    ['name','twitter:description',description],['name','twitter:image',`${ORIGIN}/og.png`],
  ].map(([key,name,value])=>`<meta ${key}="${name}" content="${escape(value)}" />`).join('\n    ');
  return shell
    .replace(/<title>.*?<\/title>/,()=>`<title>${escape(title)}</title>`)
    .replace(/<link rel="canonical" href="[^"]*"/,()=>`<link rel="canonical" href="${escape(url)}"`)
    .replace(/<meta name="description" content="[^"]*"/,()=>`<meta name="description" content="${escape(description)}"`)
    .replace(/<!-- begin social cards[\s\S]*?end social cards -->/,()=>`<!-- begin social cards (generated) -->\n    ${meta}\n    <!-- end social cards -->`);
}
/** Fixture-friendly generator; production defaults use the same selected registry seam. */
export function prerender({dist = DIST, entries = toolRegistry} = {}) {
  const categories = getCategoryRoutes(entries);
  const shell = readFileSync(join(dist,'index.html'),'utf8');
  const localCount = entries.filter(isLocalOnly).length;
  const routes = [
    {path:'/',title:'Ops Toolbox — Tools for IT operations',description:`${entries.length} tool${entries.length===1?'':'s'} for IT operations and development. ${localCount} support${localCount===1?'s':''} local, disconnected processing. Search by task or category.`},
    ...entries.map(t=>({path:`/${t.path}`,title:`${t.name} — Ops Toolbox`,description:t.description})),
    ...categories.map(({category,path})=>{
      const count=entries.filter(t=>t.category===category).length;
      return {path,title:`${category} tools — Ops Toolbox`,description:`Browse ${count} ${category.toLowerCase()} tool${count===1?'':'s'}. Search this category and filter for local-only processing.`};
    }),
    {path:'/about',title:'About Ops Toolbox',description:'How Ops Toolbox works: processing capabilities, privacy, accessibility and self-hosting.'},
  ];
  for(const route of routes){
    const target=join(dist,route.path.slice(1),'index.html');
    mkdirSync(dirname(target),{recursive:true});
    writeFileSync(target,renderRoute(shell,route));
  }
  return routes.length;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  console.log(`prerender: wrote ${prerender()} route HTML files to dist/`);
}
