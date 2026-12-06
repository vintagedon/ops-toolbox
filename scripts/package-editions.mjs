/**
 * @file package-editions.mjs
 * @description Package a verified prebuilt edition without downloading runtime dependencies.
 * @license MIT
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toolRegistry } from '../src/lib/toolRegistry.js';
import { digest, verifyEdition } from './verify-editions.mjs';

export function packageEdition({directory,outputDirectory='artifacts',entries=toolRegistry,allowDirty=false}={}) {
  const report=verifyEdition({directory,entries});
  if(report.source.unverified)throw new Error('Unverified source is a development smoke artifact and cannot be packaged, including with --allow-dirty');
  if(report.source.dirty&&!allowDirty)throw new Error('Dirty source is not a qualified release; use --allow-dirty only for explicitly named development artifacts');
  outputDirectory=resolve(outputDirectory);directory=resolve(directory);
  if(outputDirectory===directory || outputDirectory.startsWith(directory+'/'))throw new Error('Archive output must be outside the payload');
  mkdirSync(outputDirectory,{recursive:true});
  const name=`ops-toolbox-${report.edition}-${report.source.sha}${report.source.dirty?'-dirty':''}.tar.gz`;
  const archive=join(outputDirectory,name);
  execFileSync('tar',['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner','-czf',archive,'-C',directory,'.'],{stdio:'inherit',env:{...process.env,LC_ALL:'C'}});
  const checksum=archive+'.sha256';writeFileSync(checksum,`${digest(readFileSync(archive))}  ${basename(archive)}\n`);
  return {archive,checksum,edition:report.edition,source:report.source};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {const positional=process.argv.slice(2).filter(arg=>arg!=='--allow-dirty');console.log(JSON.stringify(packageEdition({directory:positional[0],outputDirectory:positional[1]??'artifacts',allowDirty:process.argv.includes('--allow-dirty')}),null,2));}
  catch(error){console.error(error.message);process.exitCode=1;}
}
