/**
 * @file verify-editions.mjs
 * @description Edition payload checksums, discovery parity and emitted-code exclusion checks.
 * @license MIT
 */
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toolRegistry } from '../src/lib/toolRegistry.js';
import { selectEdition } from '../src/lib/editionManifest.js';

export const MANIFEST = 'edition-manifest.json';
export const CHECKSUMS = 'SHA256SUMS';
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');

/** Sorted regular files only; archives never follow a payload symlink. */
export function payloadFiles(directory) {
  const files = [];
  function visit(folder) {
    for (const name of readdirSync(folder).sort()) {
      const path = join(folder, name);
      const stat = lstatSync(path);
      if (stat.isSymbolicLink()) throw new Error(`Payload symlink is not allowed: ${relative(directory, path)}`);
      if (stat.isDirectory()) visit(path);
      else if (stat.isFile()) files.push(relative(directory, path).replaceAll('\\', '/'));
      else throw new Error(`Unsupported payload entry: ${name}`);
    }
  }
  visit(directory);
  return files.sort();
}
const fail = message => { throw new Error(message); };
const equal = (actual, expected, message) => JSON.stringify(actual) === JSON.stringify(expected) || fail(message);
function validSource(source) {
  if(source?.unverified===true) return source.sha===null && source.dirty===true;
  return (source?.unverified===undefined || source.unverified===false) && /^[a-f0-9]{40}$/.test(source?.sha??'') && typeof source?.dirty==='boolean';
}
const routesFor = selection => ['/', ...selection.entries.map(tool => `/${tool.path}`), ...selection.categories.map(category => category.path), '/about'];
const cardFor = selection => ({total:selection.entries.length, local:selection.localCount, categories:selection.categories.length, edition:selection.edition});

/** Manifest and checksum list do not hash themselves; the list additionally binds the manifest. */
export function writeEditionManifest({directory, entries = toolRegistry, edition, provenance}) {
  const selection = selectEdition(entries, edition);
  if (!validSource(provenance)
      || !/^[a-f0-9]{64}$/.test(provenance?.lockfileSha256 ?? '')
      || !provenance?.toolchain?.node || !provenance?.toolchain?.npm) fail('Complete source provenance is required');
  const files = payloadFiles(directory).filter(path => ![MANIFEST, CHECKSUMS].includes(path))
    .map(path => ({path, sha256:digest(readFileSync(join(directory, path)))}));
  const manifest = {
    schemaVersion:1, edition,
    source:{sha:provenance.sha, dirty:provenance.dirty,...(provenance.unverified?{unverified:true}:{})},
    lockfileSha256:provenance.lockfileSha256, toolchain:provenance.toolchain,
    admissionRule:edition === 'airgap' ? 'processingMode === local && offlineCapable === true' : 'all validated tools',
    toolIds:selection.entries.map(tool => tool.id),
    tools:selection.entries.map(({id,path,name,category,processingMode,offlineCapable}) => ({id,path,name,category,processingMode,offlineCapable})),
    excludedRoutes:selection.excludedRoutes, categories:selection.categories,
    routePaths:routesFor(selection), localCount:selection.localCount, socialCard:cardFor(selection), files,
  };
  writeFileSync(join(directory, MANIFEST), JSON.stringify(manifest, null, 2)+'\n');
  const sums = [...files, {path:MANIFEST, sha256:digest(readFileSync(join(directory, MANIFEST)))}].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  writeFileSync(join(directory, CHECKSUMS), sums.map(file=>`${file.sha256}  ${file.path}`).join('\n')+'\n');
  return manifest;
}

/** Verify static artifact invariants. Browser/offline runtime checks remain a separate gate. */
export function verifyEdition({directory, entries = toolRegistry, expectedEdition} = {}) {
  if (!directory) fail('An artifact directory is required');
  const manifest = JSON.parse(readFileSync(join(directory, MANIFEST), 'utf8'));
  const selection = selectEdition(entries, manifest.edition);
  if (expectedEdition && manifest.edition !== expectedEdition) fail('Edition does not match expected artifact');
  if (manifest.schemaVersion !== 1 || !validSource(manifest.source)
      || !/^[a-f0-9]{64}$/.test(manifest.lockfileSha256 ?? '')
      || !manifest.toolchain?.node || !manifest.toolchain?.npm) fail('Invalid artifact provenance');
  equal(manifest.admissionRule,manifest.edition==='airgap'?'processingMode === local && offlineCapable === true':'all validated tools','Admission rule mismatch');
  equal(manifest.toolIds, selection.entries.map(tool=>tool.id), 'Selected tool inventory mismatch');
  equal(manifest.tools, selection.entries.map(({id,path,name,category,processingMode,offlineCapable})=>({id,path,name,category,processingMode,offlineCapable})), 'Selected tool metadata mismatch');
  equal(manifest.categories, selection.categories, 'Category inventory mismatch');
  equal(manifest.excludedRoutes, selection.excludedRoutes, 'Excluded route descriptor mismatch');
  equal(manifest.routePaths, routesFor(selection), 'Route inventory mismatch');
  equal(manifest.socialCard, cardFor(selection), 'Social card metadata mismatch');
  equal(JSON.parse(readFileSync(join(directory,'social-card.json'),'utf8')), cardFor(selection), 'Social card inputs mismatch');
  if (manifest.localCount !== selection.localCount) fail('Local tool count mismatch');
  const actual = payloadFiles(directory);
  const hashed = actual.filter(path=>![MANIFEST,CHECKSUMS].includes(path));
  if (!Array.isArray(manifest.files)) fail('Missing checksum inventory');
  equal(manifest.files.map(file=>file.path).sort(), hashed, 'Checksum file inventory mismatch');
  for (const file of manifest.files) {
    if (digest(readFileSync(join(directory,file.path))) !== file.sha256) fail(`Checksum mismatch: ${file.path}`);
  }
  const expectedSums = [...manifest.files, {path:MANIFEST,sha256:digest(readFileSync(join(directory,MANIFEST)))}].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)
    .map(file=>`${file.sha256}  ${file.path}`).join('\n')+'\n';
  if (readFileSync(join(directory,CHECKSUMS),'utf8') !== expectedSums) fail('Checksum list mismatch');
  const html = actual.filter(path=>path === 'index.html' || path.endsWith('/index.html')).sort();
  equal(html, routesFor(selection).map(path=>path === '/' ? 'index.html' : path.slice(1)+'/index.html').sort(), 'Prerendered route inventory mismatch');
  const sitemap = readFileSync(join(directory,'sitemap.xml'),'utf8');
  const sitemapPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>new URL(match[1].replaceAll('&amp;','&')).pathname);
  equal(sitemapPaths, routesFor(selection), 'Sitemap route inventory mismatch');
  const llms = readFileSync(join(directory,'llms.txt'),'utf8');
  for (const tool of selection.entries) {
    if (!llms.includes(`](${`https://opstoolbox.dev/${tool.path}`})`)) fail(`Missing tool discovery entry: ${tool.id}`);
  }
  for (const category of selection.categories) {
    if (!llms.includes(`](https://opstoolbox.dev${category.path})`)) fail(`Missing category discovery entry: ${category.slug}`);
  }
  const image = readFileSync(join(directory,'og.png'));
  if (image.length < 24 || image.subarray(0,8).toString('hex') !== '89504e470d0a1a0a' || image.readUInt32BE(16)!==1200 || image.readUInt32BE(20)!==630) fail('Invalid social card PNG dimensions');
  for (const path of ['nginx.conf','SERVING.md','LICENSES/NOTICE.json','LICENSES/project-LICENSE']) {
    if (!existsSync(join(directory,path))) fail(`Missing serving/license payload: ${path}`);
  }
  const inventory = JSON.parse(readFileSync(join(directory,'module-inventory.json'),'utf8'));
  if (!Array.isArray(inventory) || !inventory.length || inventory.some(chunk=>typeof chunk.fileName!=='string' || !actual.includes(chunk.fileName) || !Array.isArray(chunk.modules) || chunk.modules.some(id=>typeof id!=='string'))) fail('Invalid emitted module inventory');
  const modules = inventory.flatMap(chunk=>chunk.modules);
  if (modules.some(id=>id.startsWith('/') || /^[A-Za-z]:[\\/]/.test(id))) fail('Module inventory exposes absolute source paths');
  for (const tool of selection.entries) {
    const component = 'src/'+tool.componentPath.replace(/^\.\//,'');
    if (!modules.some(id=>id===component || id===component+'.jsx' || id===component+'.js')) fail(`Selected component absent from module inventory: ${tool.id}`);
  }
  const requestMechanisms = [];
  for (const file of actual.filter(path=>/\.(?:js|mjs|html|css|json|map|txt|md|xml)$/.test(path))) {
    const text = readFileSync(join(directory,file),'utf8');
    if (/\.(?:m?js)$/.test(file)) {
      const mechanisms = [...new Set(text.match(/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts)\b/g) ?? [])];
      if (mechanisms.length) requestMechanisms.push({file,mechanisms});
    }
    if (manifest.edition !== 'airgap') continue;
    if (/cloudflare-dns\.com|dns-query/i.test(text)) fail(`Connected endpoint leak: ${file}`);
    if (/\b(?:fetch|WebSocket|EventSource|importScripts|Worker|SharedWorker|import)\s*\(\s*["'`](?:(?:https?|wss?):)?\/\//i.test(text)
        || /\.open\s*\(\s*["'`](?:GET|POST)["'`]\s*,\s*["'`](?:(?:https?|wss?):)?\/\//i.test(text)
        || /\.sendBeacon\s*\(\s*["'`](?:(?:https?|wss?):)?\/\//i.test(text)) fail(`Active external request in airgap: ${file}`);
    if (/\.html$/.test(file) && /<(?:script|img|iframe|source|video|audio)\b[^>]*\bsrc\s*=\s*["'](?:(?:https?|wss?):)?\/\//i.test(text)) fail(`Active external request in airgap: ${file}`);
    if (/\.html$/.test(file)) {
      for(const [tag] of text.matchAll(/<link\b[^>]*>/gi)) {
        if(!/\brel\s*=\s*["'](?:canonical|alternate)["']/i.test(tag) && /\bhref\s*=\s*["'](?:(?:https?|wss?):)?\/\//i.test(tag)) fail(`Active external request in airgap: ${file}`);
      }
    }
    if (/\.css$/.test(file) && /(?:url\(\s*["']?|@import\s+["'])(?:(?:https?|wss?):)?\/\//i.test(text)) fail(`Active external request in airgap: ${file}`);
    for (const excluded of entries.filter(tool=>!selection.entries.some(selected=>selected.id===tool.id))) {
      if (text.includes(excluded.name)) fail(`Connected discovery leak: ${file}`);
    }
  }
  if (manifest.edition === 'airgap') {
    if (actual.some(path=>/(?:^|\/)(?:DnsLookup|dnsClient|dnsLookup)(?:[-.]|$)/i.test(path))) fail('Connected chunk leak in airgap');
    if (modules.some(id=>/(?:^|\/)(?:DnsLookup|dnsClient|dnsLookup)(?:\.[cm]?[jt]sx?)?(?:\?|$)/i.test(id))) fail('Connected module leak in airgap');
    for (const tool of entries.filter(tool=>!selection.entries.some(selected=>selected.id===tool.id))) {
      const component='src/'+tool.componentPath.replace(/^\.\//,'');
      if (modules.some(id=>id===component || id.startsWith(component+'.'))) fail(`Connected component leak: ${tool.id}`);
    }
  }
  return {edition:manifest.edition,source:manifest.source,toolIds:manifest.toolIds,routeCount:manifest.routePaths.length,fileCount:actual.length,moduleCount:modules.length,requestMechanisms};
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify(verifyEdition({directory:process.argv[2],expectedEdition:process.argv[3]}),null,2)); }
  catch(error) { console.error(error.message); process.exitCode=1; }
}
