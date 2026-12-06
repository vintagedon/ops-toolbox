// @vitest-environment node
/** @file Integration regression for build-watch capability and lazy import selection. */
import {it,expect} from 'vitest';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

it.each(['build','dev','vitest'])('refreshes every edition module when the canonical registry changes during %s watch',mode=>{
 const root=fileURLToPath(new URL('../../',import.meta.url));
 const runner=fileURLToPath(new URL('./editionWatch.fixture.mjs',import.meta.url));
 const output=execFileSync(process.execPath,[runner,root,mode],{encoding:'utf8',timeout:55000});
 const receipt={build:'Registry watch updated registry, components and excluded routes in both directions',dev:'DEV_AUTO_REFRESH_PASS',vitest:'VITEST_AUTO_REFRESH_PASS'};
 expect(output).toContain(receipt[mode]);
},60000);
