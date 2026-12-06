/** @file Isolated real Vite watch fixture; invoked only by editionWatch.test.js. */
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const repo=process.argv[2];
const mode=process.argv[3]??'build';
const {build,createServer}=await import(pathToFileURL(join(repo,'node_modules/vite/dist/node/index.js')));
const root=mkdtempSync(join(tmpdir(),'ops-watch-'));
let watcher,server,child;let output="";
try {
 mkdirSync(join(root,'src/lib'),{recursive:true});mkdirSync(join(root,'src/tools'),{recursive:true});
 symlinkSync(join(repo,'node_modules'),join(root,'node_modules'),'dir');
 writeFileSync(join(root,'package.json'),'{"type":"module"}');
 for(const file of ['vite.config.js','src/lib/editionManifest.js','src/lib/toolFilters.js'])writeFileSync(join(root,file),readFileSync(join(repo,file)));
 const local={id:'local',path:'local',name:'WATCH_LOCAL',description:'Local tool',category:'Data',processingMode:'local',offlineCapable:true,componentPath:'./tools/Local'};
 const remote={id:'dns',path:'dns',name:'WATCH_DNS',description:'Remote tool',category:'Data',processingMode:'remote',offlineCapable:false,componentPath:'./tools/Dns'};
 const registry=entries=>`export const toolRegistry = [\n${entries.map(e=>JSON.stringify(e)).join(',\n')}\n];\n`;
 writeFileSync(join(root,'src/lib/toolRegistry.js'),registry([local,remote]));
 writeFileSync(join(root,'src/tools/Local.js'),'export default function Local(){ return "LOCAL_COMPONENT"; }');
 writeFileSync(join(root,'src/tools/Dns.js'),'export default function Dns(){ return "DNS_COMPONENT"; }');
 writeFileSync(join(root,'index.html'),'<script type="module" src="/src/main.js"></script>');
 writeFileSync(join(root,'src/main.js'),'import {toolRegistry} from "./lib/toolRegistry.js";import components from "virtual:tool-components";import {excludedRoutes} from "virtual:edition";globalThis.result={toolRegistry,components,excludedRoutes};');
 process.env.OPS_EDITION='airgap';
 if(mode==='dev'){
 server=await createServer({root,configFile:join(root,'vite.config.js'),server:{host:'127.0.0.1',port:0}});
 await server.listen();
 writeFileSync(join(root,'src/read.js'),'import {toolRegistry} from "./lib/toolRegistry.js";import components from "virtual:tool-components";import {excludedRoutes} from "virtual:edition";export const result={entries:toolRegistry.map(t=>t.id),components:Object.keys(components),excluded:excludedRoutes.map(t=>t.path)};');
 const inspect=async()=>JSON.parse(JSON.stringify((await server.ssrLoadModule('/src/read.js')).result));
 assert.deepEqual(await inspect(),{entries:['local'],components:['local'],excluded:['dns']});
 const after={entries:['local','dns'],components:['local','dns'],excluded:[]};
 writeFileSync(join(root,'src/lib/toolRegistry.js'),registry([local,{...remote,processingMode:'local',offlineCapable:true}]));
 const deadline=Date.now()+15000;let result;
 do {await new Promise(resolve=>setTimeout(resolve,100));try{result=await inspect();}catch{continue;}if(JSON.stringify(result)===JSON.stringify(after))break;}while(Date.now()<deadline);
 assert.deepEqual(result,after);
 console.log('DEV_AUTO_REFRESH_PASS',JSON.stringify(result));
 } else if(mode==='vitest'){
 mkdirSync(join(root,'tests'),{recursive:true});writeFileSync(join(root,'tests/setup.js'),'');
 const expectedPath=join(root,'expected.json'),receiptPath=join(root,'receipt.json');
 writeFileSync(expectedPath,JSON.stringify({entries:['local'],components:['local'],excluded:['dns']}));
 writeFileSync(join(root,'watch.test.js'),`import {it,expect} from 'vitest';import {readFileSync,writeFileSync} from 'node:fs';import {toolRegistry} from './src/lib/toolRegistry.js';import components from 'virtual:tool-components';import {excludedRoutes} from 'virtual:edition';it('refreshes all virtual modules',()=>{const expected=JSON.parse(readFileSync(${JSON.stringify(expectedPath)},'utf8'));const result={entries:toolRegistry.map(t=>t.id),components:Object.keys(components),excluded:excludedRoutes.map(t=>t.path)};expect(result).toEqual(expected);writeFileSync(${JSON.stringify(receiptPath)},JSON.stringify(result));});`);
 child=spawn(process.execPath,[join(repo,'node_modules/vitest/vitest.mjs'),'--watch','--root',root,'--config',join(root,'vite.config.js'),'--environment','node','--reporter','verbose','watch.test.js'],{cwd:root,env:{...process.env,OPS_EDITION:'airgap'},stdio:['ignore','pipe','pipe']});
 child.stdout.on('data',chunk=>{output+=chunk;});child.stderr.on('data',chunk=>{output+=chunk;});
 const waitFor=async(expected)=>{const deadline=Date.now()+20000;while(Date.now()<deadline){try{const result=JSON.parse(readFileSync(receiptPath,'utf8'));if(JSON.stringify(result)===JSON.stringify(expected))return result;}catch{}await new Promise(resolve=>setTimeout(resolve,100));}throw new Error('No expected Vitest watch result: '+output);};
 const before={entries:['local'],components:['local'],excluded:['dns']};
 await waitFor(before);
 const readyDeadline=Date.now()+10000;
 while(!output.includes('Waiting for file changes')){if(Date.now()>readyDeadline)throw new Error('Vitest did not become watch-ready: '+output);await new Promise(resolve=>setTimeout(resolve,50));}
 await new Promise(resolve=>setTimeout(resolve,100));
 const after={entries:['local','dns'],components:['local','dns'],excluded:[]};
 writeFileSync(expectedPath,JSON.stringify(after));
 writeFileSync(join(root,'src/lib/toolRegistry.js'),registry([local,{...remote,processingMode:'local',offlineCapable:true}]));
 await waitFor(after);
 console.log('VITEST_AUTO_REFRESH_PASS',JSON.stringify(after));
 } else {
 watcher=await build({root,configFile:join(root,'vite.config.js'),logLevel:'error',build:{watch:{},minify:false}});
 const next=()=>new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{watcher.off('event',listener);reject(new Error('No rebuilt bundle after registry change'));},15000);const listener=e=>{if(e.code==='ERROR'){clearTimeout(timeout);reject(e.error);}if(e.code==='END'){clearTimeout(timeout);watcher.off('event',listener);resolve();}};watcher.on('event',listener);});
 await next();
 const inventory=()=>JSON.parse(readFileSync(join(root,'dist/module-inventory.json'),'utf8'));
 let inspection=0;
 const inspect=async()=>{
  const entry=inventory().find(chunk=>chunk.modules.includes('src/main.js'));
  globalThis.document={createElement:()=>({relList:{supports:()=>true}})};
  await import(`${pathToFileURL(join(root,'dist',entry.fileName)).href}?inspection=${inspection++}`);
  return {entries:globalThis.result.toolRegistry.map(t=>t.id),components:Object.keys(globalThis.result.components),excluded:globalThis.result.excludedRoutes.map(t=>t.path)};
 };
 assert.deepEqual(await inspect(),{entries:['local'],components:['local'],excluded:['dns']});
 const changed=next();
 writeFileSync(join(root,'src/lib/toolRegistry.js'),registry([local,{...remote,processingMode:'local',offlineCapable:true}]));
 await changed;
 const after=inventory();
 assert.deepEqual(await inspect(),{entries:['local','dns'],components:['local','dns'],excluded:[]});
 const modules=after.flatMap(x=>x.modules);
 if(!modules.includes('src/tools/Dns.js'))throw new Error('Registry rebuilt but component selection remains stale');
 const reverted=next();
 writeFileSync(join(root,'src/lib/toolRegistry.js'),registry([local,remote]));
 await reverted;
 assert.deepEqual(await inspect(),{entries:['local'],components:['local'],excluded:['dns']});
 assert.equal(inventory().some(chunk=>chunk.modules.includes('src/tools/Dns.js')),false);
 console.log('Registry watch updated registry, components and excluded routes in both directions');
 }
} finally {
 await watcher?.close();await server?.close();
 if(child&&child.exitCode===null&&child.signalCode===null)await new Promise(resolve=>{child.once('exit',resolve);child.kill('SIGTERM');});
 // A watcher restart can finish a cache write during teardown.
 rmSync(root,{recursive:true,force:true,maxRetries:3,retryDelay:50});
}
