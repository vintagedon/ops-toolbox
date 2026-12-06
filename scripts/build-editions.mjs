/**
 * @file build-editions.mjs
 * @description Isolated full/airgap static builds with explicit source provenance and notices.
 * @license MIT
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toolRegistry } from '../src/lib/toolRegistry.js';
import { selectEdition } from '../src/lib/editionManifest.js';
import { prerender } from './prerender.mjs';
import { generateMeta } from './generate-meta.mjs';
import { digest, verifyEdition, writeEditionManifest } from './verify-editions.mjs';
const ROOT = fileURLToPath(new URL('..',import.meta.url));

export function getBuildPaths(root,edition,compatibility=false) {
  if (!['full','airgap'].includes(edition) || (compatibility && edition!=='full')) throw new Error('Invalid edition build selector');
  return {stage:join(root,'.generated','editions',compatibility?'compat-full':edition),directory:join(root,'dist',...(compatibility?[]:[edition]))};
}

/** Missing .git never silently becomes clean source; container builders must supply both fields. */
export function readProvenance(root, env=process.env, run=execFileSync) {
  let sha,dirty,unverified=false;
  if (env.OPS_SOURCE_SHA !== undefined || env.OPS_SOURCE_DIRTY !== undefined) {
    if(env.OPS_SOURCE_SHA==='unknown' && env.OPS_SOURCE_DIRTY==='true') {
      sha=null;dirty=true;unverified=true;
    } else {
      if (!/^[a-f0-9]{40}$/.test(env.OPS_SOURCE_SHA ?? '') || !['true','false'].includes(env.OPS_SOURCE_DIRTY)) throw new Error('Explicit source SHA and dirty state true/false are required');
      sha=env.OPS_SOURCE_SHA; dirty=env.OPS_SOURCE_DIRTY==='true';
    }
  } else {
    try {
      sha=run('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
      dirty=Boolean(run('git',['status','--porcelain','--untracked-files=all'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim());
    } catch { throw new Error('Source provenance unavailable: supply OPS_SOURCE_SHA and OPS_SOURCE_DIRTY when .git is excluded'); }
  }
  if (!unverified && !/^[a-f0-9]{40}$/.test(sha)) throw new Error('Invalid source revision');
  const npm=run('npm',['--version'],{cwd:root,encoding:'utf8'}).trim();
  return {sha,dirty,...(unverified?{unverified:true}:{}),lockfileSha256:digest(readFileSync(join(root,'package-lock.json'))),toolchain:{node:process.version,npm}};
}

/** Include license metadata and available upstream license/notice files for emitted npm packages. */
export function bundleNotices(root,directory) {
  const target=join(directory,'LICENSES');mkdirSync(target,{recursive:true});
  cpSync(join(root,'LICENSE'),join(target,'project-LICENSE'));
  const inventory=JSON.parse(readFileSync(join(directory,'module-inventory.json'),'utf8'));
  const sentinel=join(root,'src/styles/sentinel-attribution.md');
  if(existsSync(sentinel))cpSync(sentinel,join(target,'Sentinel-attribution.md'));
  const bundledModules=inventory.flatMap(chunk=>chunk.modules);
  const wordlists=[];
  if(bundledModules.some(id=>/src\/lib\/wordlist(?:-eff-long)?\.js$/.test(id)))wordlists.push(`EFF Short Wordlist 2.0 and EFF Long Wordlist
Electronic Frontier Foundation. Repository source notices retain Creative Commons Attribution 3.0:
https://creativecommons.org/licenses/by/3.0/
Sources: https://www.eff.org/files/2016/09/08/eff_short_wordlist_2_0.txt
https://www.eff.org/files/2016/07/18/eff_large_wordlist.txt
The lists are represented as JavaScript arrays for local passphrase generation.
Current publisher policy: https://www.eff.org/copyright (CC BY 4.0 for original EFF material unless otherwise noted).`);
  if(bundledModules.some(id=>/src\/lib\/wordlist-diceware\.js$/.test(id)))wordlists.push(`Original English Diceware Wordlist
Arnold G. Reinhold; based on an earlier list by Peter Kwangjun Suk.
Source: https://theworld.com/~reinhold/diceware.wordlist.asc
The publisher licenses its rights in the English wordlist under CC BY 4.0:
https://creativecommons.org/licenses/by/4.0/
Publisher notice: https://theworld.com/~reinhold/diceware.html
Diceware is a trademark of A G Reinhold. The list is represented as a JavaScript array; dice indices/signature framing are omitted.`);
  if(wordlists.length)writeFileSync(join(target,'wordlists-NOTICE.txt'),wordlists.join('\n\n')+'\n');
  const packages=new Set();
  for (const id of inventory.flatMap(chunk=>chunk.modules)) {
    const marker=id.lastIndexOf('node_modules/');if(marker<0)continue;
    const parts=id.slice(marker+'node_modules/'.length).split('/');
    packages.add(id.slice(0,marker)+'node_modules/'+parts.slice(0,parts[0].startsWith('@')?2:1).join('/'));
  }
  const notices=[];
  for(const path of [...packages].sort()) {
    const folder=join(root,path);const metadata=JSON.parse(readFileSync(join(folder,'package.json'),'utf8'));
    const name=`${metadata.name.replaceAll('/','_')}--${metadata.version}`;
    const destination=join(target,name);mkdirSync(destination,{recursive:true});
    const files=readdirSync(folder).filter(file=>/^(?:licen[sc]e|copying|notice|ofl)(?:[._-]|$)/i.test(file));
    for(const file of files)cpSync(join(folder,file),join(destination,file),{recursive:true});
    notices.push({name:metadata.name,version:metadata.version,license:metadata.license??metadata.licenses??'Not declared',repository:metadata.repository??null,notices:files.map(file=>`${name}/${file}`)});
  }
  writeFileSync(join(target,'NOTICE.json'),JSON.stringify({project:'Ops Toolbox',projectLicense:'MIT',packages:notices},null,2)+'\n');
  writeFileSync(join(target,'README.txt'),'Bundled npm package license metadata and available upstream license/notice files. NOTICE.json lists the emitted packages; project-LICENSE covers Ops Toolbox. Font licenses accompany their emitted packages.\n');
  return notices;
}

function servingFiles(root,directory,edition) {
  cpSync(join(root,'docker/nginx.conf'),join(directory,'nginx.conf'));
  writeFileSync(join(directory,'SERVING.md'),`# Ops Toolbox ${edition} edition\n\nThis archive contains prebuilt static files. Runtime needs an already available local HTTP server; Node, npm and Internet access are not required to serve it. Direct file:// use is not supported.\n\nWith nginx already installed, place these files in its document root and adapt the included nginx.conf server block to that directory and your local listening address. Preserve the SPA fallback and /assets/ missing-file behavior. Open the resulting HTTP address, including deep tool links. Do not use a server that returns a 404 for unknown application routes.\n\n${edition==='airgap'?'This edition contains only tools declared local and offline capable.':'Local tools process inputs locally. Connected tools disclose their provider and transmit inputs only when explicitly requested; they require network access.'}\n\nVerify the extracted payload with \`sha256sum -c SHA256SUMS\`. The manifest records source, dirty state, selected tool IDs, admission rule and toolchain. Build and image-transfer instructions are in the repository documentation.\n`);
}

/** Compile to an isolated staging tree; failed builds never destroy a prior artifact. */
export function buildEdition({root=ROOT,edition='full',compatibility=false,entries=toolRegistry,provenance,run=execFileSync}={}) {
  root=resolve(root);
  const selection=selectEdition(entries,edition);
  const {stage,directory}=getBuildPaths(root,edition,compatibility);
  if(compatibility && ['full','airgap'].some(name=>existsSync(join(directory,name)))) throw new Error('Compatibility build refuses dist/ containing edition subdirectories; use a separate clean checkout');
  const gitDerived=provenance == null && process.env.OPS_SOURCE_SHA === undefined && process.env.OPS_SOURCE_DIRTY === undefined;
  const source=provenance??readProvenance(root,process.env,run);
  rmSync(stage,{recursive:true,force:true});mkdirSync(stage,{recursive:true});
  try {
    run(process.execPath,[join(root,'node_modules/vite/bin/vite.js'),'build','--outDir',stage,'--emptyOutDir'],{cwd:root,env:{...process.env,OPS_EDITION:edition},stdio:'inherit'});
    prerender({dist:stage,entries:selection.entries});generateMeta({dist:stage,entries:selection.entries});
    const counts={total:selection.entries.length,local:selection.localCount,categories:selection.categories.length,edition};
    const countsPath=join(stage,'social-card.json');writeFileSync(countsPath,JSON.stringify(counts,null,2)+'\n');
    run('python3',[join(root,'scripts/generate_og_card.py'),'--counts-json',countsPath,'--output',join(stage,'og.png')],{cwd:root,stdio:'inherit'});
    const imageToolchain=JSON.parse(run('python3',['-c','import json, platform, PIL; print(json.dumps({"python": platform.python_version(), "pillow": PIL.__version__}))'],{cwd:root,encoding:'utf8'}));
    servingFiles(root,stage,edition);bundleNotices(root,stage);
    writeEditionManifest({directory:stage,entries,edition,provenance:{...source,toolchain:{...source.toolchain,...imageToolchain}}});
    const report=verifyEdition({directory:stage,entries,expectedEdition:edition});
    // Stage and output live below one checkout, making the final rename local.
    if(compatibility && ['full','airgap'].some(name=>existsSync(join(directory,name)))) throw new Error('Compatibility build refuses dist/ containing edition subdirectories; use a separate clean checkout');
    // Never publish a mixed build under the revision sampled before compilation.
    // Explicit container provenance is an operator assertion, not a Git checkout.
    if(gitDerived) {
      const current=readProvenance(root,{},run);
      if(['sha','dirty','lockfileSha256'].some(key=>current[key]!==source[key])) throw new Error('Source changed during build; previous output preserved. Rebuild from a stable checkout.');
    }
    mkdirSync(dirname(directory),{recursive:true});rmSync(directory,{recursive:true,force:true});renameSync(stage,directory);
    return {directory,manifest:join(directory,'edition-manifest.json'),report};
  } catch(error) { rmSync(stage,{recursive:true,force:true});throw error; }
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try { const mode=process.argv[2]??'compat';const result=buildEdition({edition:mode==='compat'?'full':mode,compatibility:mode==='compat'});console.log(JSON.stringify(result,null,2)); }
  catch(error) {console.error(error.message);process.exitCode=1;}
}
