/**
 * @file package-editions.mjs
 * @description Package a verified prebuilt edition without downloading runtime dependencies.
 * @license MIT
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync, realpathSync, lstatSync, copyFileSync } from 'node:fs';
import path, { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toolRegistry } from '../src/lib/toolRegistry.js';
import { digest, verifyEdition } from './verify-editions.mjs';

/** Whether an output path is the payload itself or a descendant, on its native platform. */
export function isWithinPayload(directory, outputDirectory, paths = path) {
  const child = paths.relative(paths.resolve(directory), paths.resolve(outputDirectory));
  return child === '' || (!paths.isAbsolute(child) && child !== '..' && !child.startsWith(`..${paths.sep}`));
}

/** Resolve existing ancestors before mkdir so a symlink cannot create output inside the payload. */
function physicalOutputPath(destination) {
  let candidate=resolve(destination);
  const missing=[];
  for (;;) {
    try {return resolve(realpathSync(candidate),...missing);}
    catch(error) {
      if(error.code!=='ENOENT')throw error;
      // A dangling link is not a missing directory that packaging may create.
      try {
        if(lstatSync(candidate).isSymbolicLink())throw new Error(`Archive output has an unresolved symlink: ${candidate}`,{cause:error});
      } catch(statError) {if(statError.code!=='ENOENT')throw statError;}
      const parent=dirname(candidate);
      if(parent===candidate)throw error;
      missing.unshift(basename(candidate));candidate=parent;
    }
  }
}

// Retry only transient rollback locks. Move the sidecar back into staging
// rather than recursively removing a path in the operator's output directory.
function restoreChecksum(from, to) {
  let waitBuffer;
  for (let attempt = 0; ; attempt++) {
    try { renameSync(from, to); return; }
    catch (error) {
      if (attempt === 3 || (error.code !== 'EBUSY' && error.code !== 'EPERM')) throw error;
      waitBuffer ??= new Int32Array(new SharedArrayBuffer(4));
      Atomics.wait(waitBuffer, 0, 0, 50 * (attempt + 1));
    }
  }
}

export function packageEdition({directory,outputDirectory='artifacts',entries=toolRegistry,allowDirty=false,run=execFileSync}={}) {
  const report=verifyEdition({directory,entries});
  if(report.source.unverified)throw new Error('Unverified source is a development smoke artifact and cannot be packaged, including with --allow-dirty');
  if(report.source.dirty&&!allowDirty)throw new Error('Dirty source is not a qualified release; use --allow-dirty only for explicitly named development artifacts');
  outputDirectory=physicalOutputPath(outputDirectory);directory=realpathSync(directory);
  if(isWithinPayload(directory,outputDirectory))throw new Error('Archive output must be outside the payload');
  mkdirSync(outputDirectory,{recursive:true});
  outputDirectory=realpathSync(outputDirectory);
  if(isWithinPayload(directory,outputDirectory))throw new Error('Archive output must be outside the payload');
  const name=`ops-toolbox-${report.edition}-${report.source.sha}${report.source.dirty?'-dirty':''}.tar.gz`;
  const archive=join(outputDirectory,name);
  const staging=mkdtempSync(join(outputDirectory,'.ops-package-'));
  const stagedArchive=join(staging,name);
  const checksum=archive+'.sha256';
  let operationError, recoveryNeeded = false;
  try {
    run('tar',['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner','-czf',stagedArchive,'-C',directory,'.'],{stdio:'inherit',env:{...process.env,LC_ALL:'C'}});
    const stagedChecksum=stagedArchive+'.sha256';
    writeFileSync(stagedChecksum,`${digest(readFileSync(stagedArchive))}  ${basename(archive)}\n`);
    const priorChecksum = join(staging, 'previous.sha256');
    const prior = lstatSync(checksum, { throwIfNoEntry: false });
    if (prior && !prior.isFile()) throw new Error(`Archive checksum is not a regular file: ${checksum}`);
    if (prior) copyFileSync(checksum, priorChecksum);
    // Publish the archive last. If only its rename fails, restore the sidecar
    // that belonged to the untouched previous archive (or remove the new one).
    renameSync(stagedChecksum, checksum);
    try {
      renameSync(stagedArchive, archive);
    } catch (publishError) {
      try {
        if (prior) restoreChecksum(priorChecksum, checksum);
        else restoreChecksum(checksum, stagedChecksum);
      } catch (restoreError) {
        recoveryNeeded = true;
        throw new AggregateError([publishError, restoreError],
          `Archive publication failed: ${publishError.message}; checksum rollback failed: ${restoreError.message}. The new checksum remains at ${checksum}, but the archive was not replaced. Do not use the pair until recovered. Staging retained at ${staging}`,
          { cause: publishError });
      }
      throw publishError;
    }
  } catch(error) {operationError=error;throw error;}
  finally {
    if (!recoveryNeeded) {
      try {rmSync(staging,{recursive:true,force:true,maxRetries:3,retryDelay:50});}
      catch(cleanupError) {
        const detail=`Archive staging cleanup failed for ${staging}: ${cleanupError.message}`;
        if(operationError)throw new AggregateError([operationError,cleanupError],`${operationError.message}; ${detail}`,{cause:operationError});
        throw new Error(`Archive and checksum published at ${archive} and ${checksum}. ${detail}`,{cause:cleanupError});
      }
    }
  }
  return {archive,checksum,edition:report.edition,source:report.source};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {const positional=process.argv.slice(2).filter(arg=>arg!=='--allow-dirty');console.log(JSON.stringify(packageEdition({directory:positional[0],outputDirectory:positional[1]??'artifacts',allowDirty:process.argv.includes('--allow-dirty')}),null,2));}
  catch(error){console.error(error.message);process.exitCode=1;}
}
