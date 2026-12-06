// @vitest-environment node
/** @file Integration regression for build-watch capability and lazy import selection. */
import {it,expect} from 'vitest';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

it('refreshes every edition module when the canonical registry changes during build watch',()=>{
 const root=fileURLToPath(new URL('../../',import.meta.url));
 const runner=fileURLToPath(new URL('./editionWatch.fixture.mjs',import.meta.url));
 const output=execFileSync(process.execPath,[runner,root],{encoding:'utf8',timeout:40000});
 expect(output).toContain('Registry watch updated registry, components and excluded routes in both directions');
},45000);
