/**
 * @file package-editions.mjs
 * @description Package a verified prebuilt edition without downloading runtime dependencies.
 * @license MIT
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path, { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toolRegistry } from '../src/lib/toolRegistry.js';
import { digest, verifyEdition } from './verify-editions.mjs';

/** Whether an output path is the payload itself or a descendant, on its native platform. */
export function isWithinPayload(directory, outputDirectory, paths = path) {
  const child = paths.relative(paths.resolve(directory), paths.resolve(outputDirectory));
  return child === '' || (!paths.isAbsolute(child) && child !== '..' && !child.startsWith(`..${paths.sep}`));
}

export function packageEdition({directory,outputDirectory='artifacts',entries=toolRegistry,allowDirty=false,run=execFileSync}={}) {
  const report=verifyEdition({directory,entries});
  if(report.source.unverified)throw new Error('Unverified source is a development smoke artifact and cannot be packaged, including with --allow-dirty');
  if(report.source.dirty&&!allowDirty)throw new Error('Dirty source is not a qualified release; use --allow-dirty only for explicitly named development artifacts');
  outputDirectory=resolve(outputDirectory);directory=resolve(directory);
  if(isWithinPayload(directory,outputDirectory))throw new Error('Archive output must be outside the payload');
  mkdirSync(outputDirectory,{recursive:true});
  const name=`ops-toolbox-${report.edition}-${report.source.sha}${report.source.dirty?'-dirty':''}.tar.gz`;
  const archive=join(outputDirectory,name);
  const staging=mkdtempSync(join(outputDirectory,'.ops-package-'));
  const stagedArchive=join(staging,name);
  const checksum=archive+'.sha256';
  try {
    run('tar',['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner','-czf',stagedArchive,'-C',directory,'.'],{stdio:'inherit',env:{...process.env,LC_ALL:'C'}});
    const stagedChecksum=stagedArchive+'.sha256';
    writeFileSync(stagedChecksum,`${digest(readFileSync(stagedArchive))}  ${basename(archive)}\n`);
    // Do not expose a release-named archive or replace a prior one until tar succeeds.
    renameSync(stagedArchive,archive);
    renameSync(stagedChecksum,checksum);
  } finally {rmSync(staging,{recursive:true,force:true});}
  return {archive,checksum,edition:report.edition,source:report.source};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {const positional=process.argv.slice(2).filter(arg=>arg!=='--allow-dirty');console.log(JSON.stringify(packageEdition({directory:positional[0],outputDirectory:positional[1]??'artifacts',allowDirty:process.argv.includes('--allow-dirty')}),null,2));}
  catch(error){console.error(error.message);process.exitCode=1;}
}
