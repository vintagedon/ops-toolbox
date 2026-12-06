// @vitest-environment node
/** @file Self-contained edition build, provenance, packaging and exclusion regressions. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, readdirSync, symlinkSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, posix, win32 } from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildEdition, getBuildPaths, readProvenance, bundleNotices } from '../../scripts/build-editions.mjs';
import { verifyEdition, writeEditionManifest } from '../../scripts/verify-editions.mjs';
import { packageEdition, isWithinPayload } from '../../scripts/package-editions.mjs';
const fsFault = vi.hoisted(() => ({ rename: null }));
vi.mock('node:fs', async importOriginal => {
 const actual = await importOriginal();
 return { ...actual, renameSync: (from, to) => {
  fsFault.rename?.(from, to);
  return actual.renameSync(from, to);
 } };
});
const roots=[];
const local={id:'local',path:'local',name:'Local Tool',description:'Transform text locally.',category:'Data',processingMode:'local',offlineCapable:true,componentPath:'./tools/Local'};
const remote={id:'dns-lookup',path:'dns-lookup',name:'DNS Lookup',description:'Explicit DNS lookup.',category:'Networking',processingMode:'remote',offlineCapable:false,componentPath:'./tools/DnsLookup'};
const entries=[local,remote];
const source={sha:'a'.repeat(40),dirty:false,lockfileSha256:'b'.repeat(64),toolchain:{node:'v22.23.5',npm:'12.0.2'}};
function fixture(){const root=mkdtempSync(join(tmpdir(),'ops-editions-'));roots.push(root);mkdirSync(join(root,'docker'),{recursive:true});writeFileSync(join(root,'docker/nginx.conf'),'server { listen 80; location / { try_files $uri/index.html $uri /index.html; } }');writeFileSync(join(root,'LICENSE'),'Fixture MIT license');writeFileSync(join(root,'package.json'),'{"name":"fixture"}');writeFileSync(join(root,'package-lock.json'),'{"lockfileVersion":3}');return root;}
const shell='<!doctype html><title>Initial</title><meta name="description" content="Initial"><link rel="canonical" href="https://opstoolbox.dev/"><!-- begin social cards -->old<!-- end social cards -->';
function fakeRun(command,args,options){
 if(args.includes('build')){const out=args[args.indexOf('--outDir')+1];mkdirSync(join(out,'assets'),{recursive:true});writeFileSync(join(out,'index.html'),shell);const selected=options.env.OPS_EDITION==='airgap'?[local]:entries;writeFileSync(join(out,'assets/app.js'),'export const runtime = "local";');writeFileSync(join(out,'module-inventory.json'),JSON.stringify([{fileName:'assets/app.js',modules:['src/App.jsx',...selected.map(t=>'src/'+t.componentPath.slice(2)+'.jsx')]}]));return '';}
 if(command==='python3'&&args[0]==='-c')return JSON.stringify({python:'3.14.0',pillow:'12.0.0'});
 if(command==='python3'){const out=args[args.indexOf('--output')+1];const image=Buffer.alloc(24);Buffer.from('89504e470d0a1a0a','hex').copy(image);image.writeUInt32BE(1200,16);image.writeUInt32BE(630,20);writeFileSync(out,image);return '';}
 throw new Error('Unexpected fixture command '+command);
}
function build(root,edition='airgap',extra={}){return buildEdition({root,edition,entries,provenance:source,run:fakeRun,...extra});}
afterEach(()=>{vi.unstubAllEnvs();for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true});});
describe('isolated build outputs',()=>{
 it.each([['full','airgap'],['airgap','full']])('preserves outputs when building %s then %s',(first,second)=>{const root=fixture();build(root,first);writeFileSync(join(root,'dist',first,'sentinel.txt'),'keep');build(root,second);expect(readFileSync(join(root,'dist',first,'sentinel.txt'),'utf8')).toBe('keep');expect(existsSync(join(root,'dist',second,'index.html'))).toBe(true);});
 it('cleans stale selected output without touching the other edition',()=>{const root=fixture();build(root,'full');build(root);writeFileSync(join(root,'dist/airgap/assets/DnsLookup-stale.js'),'bad');const before=readFileSync(join(root,'dist/full/edition-manifest.json'),'utf8');build(root);expect(existsSync(join(root,'dist/airgap/assets/DnsLookup-stale.js'))).toBe(false);expect(readFileSync(join(root,'dist/full/edition-manifest.json'),'utf8')).toBe(before);});
 it('leaves both existing outputs intact when a build fails',()=>{const root=fixture();build(root,'full');build(root);const before=readFileSync(join(root,'dist/airgap/SHA256SUMS'),'utf8');expect(()=>build(root,'airgap',{run:()=>{throw new Error('compile failed');}})).toThrow('compile failed');expect(readFileSync(join(root,'dist/airgap/SHA256SUMS'),'utf8')).toBe(before);expect(existsSync(join(root,'dist/full/index.html'))).toBe(true);});
 it('keeps compatibility output at root and refuses to erase edition subdirectories',()=>{const root=fixture();build(root,'full',{compatibility:true});expect(existsSync(join(root,'dist/index.html'))).toBe(true);expect(existsSync(join(root,'dist/full/index.html'))).toBe(false);build(root,'airgap');expect(()=>build(root,'full',{compatibility:true})).toThrow(/edition subdirectories/);expect(existsSync(join(root,'dist/airgap/index.html'))).toBe(true);});
 it('rejects unknown edition/path selector before deleting anything',()=>{const root=fixture();expect(()=>getBuildPaths(root,'../escape')).toThrow(/edition/i);});
});
describe('artifact qualification',()=>{
 it('checks registry, routes, categories, social inputs, inventory and non-circular hashes',()=>{const root=fixture();const {directory}=build(root);const report=verifyEdition({directory,entries,expectedEdition:'airgap'});expect(report.toolIds).toEqual(['local']);expect(report.routeCount).toBe(4);const manifest=JSON.parse(readFileSync(join(directory,'edition-manifest.json')));expect(manifest.files.some(f=>['SHA256SUMS','edition-manifest.json'].includes(f.path))).toBe(false);expect(readFileSync(join(directory,'SHA256SUMS'),'utf8')).toContain('edition-manifest.json');expect(existsSync(join(directory,'nginx.conf'))).toBe(true);expect(readFileSync(join(directory,'SERVING.md'),'utf8')).toContain('already available local HTTP server');});
 it.each(['endpoint','chunk','module','discovery','active-request'])('rejects planted %s leaks even after hashes are refreshed',kind=>{const root=fixture();const {directory}=build(root);if(kind==='endpoint')writeFileSync(join(directory,'assets/app.js'),'const endpoint="https://cloudflare-dns.com/dns-query";');if(kind==='chunk')writeFileSync(join(directory,'assets/DnsLookup-planted.js'),'export const x=1;');if(kind==='module')writeFileSync(join(directory,'module-inventory.json'),JSON.stringify([{fileName:'assets/app.js',modules:['src/App.jsx','src/tools/Local.jsx','src/lib/dnsClient.js']}]));if(kind==='discovery')writeFileSync(join(directory,'llms.txt'),readFileSync(join(directory,'llms.txt'),'utf8')+'\nDNS Lookup');if(kind==='active-request')writeFileSync(join(directory,'assets/app.js'),'fetch("https://unexpected.example/query")');writeEditionManifest({directory,entries,edition:'airgap',provenance:source});expect(()=>verifyEdition({directory,entries})).toThrow(/leak|connected|request|discovery/i);});
 it('detects missing and modified assets',()=>{const root=fixture();const {directory}=build(root);writeFileSync(join(directory,'assets/app.js'),'changed');expect(()=>verifyEdition({directory,entries})).toThrow(/checksum/i);});
 it('rejects extra unlisted files rather than silently accepting them',()=>{const root=fixture();const {directory}=build(root);writeFileSync(join(directory,'old.js'),'stale');expect(()=>verifyEdition({directory,entries})).toThrow(/inventory|checksum/i);});
 it('verifies full edition includes the connected route and implementation',()=>{const root=fixture();const {directory}=build(root,'full');expect(verifyEdition({directory,entries}).toolIds).toEqual(['local','dns-lookup']);expect(existsSync(join(directory,'dns-lookup/index.html'))).toBe(true);});
});
describe('provenance and archives',()=>{
 it('requires explicit dirty state with externally supplied source SHA',()=>{const root=fixture();expect(()=>readProvenance(root,{OPS_SOURCE_SHA:source.sha})).toThrow(/dirty/i);expect(readProvenance(root,{OPS_SOURCE_SHA:source.sha,OPS_SOURCE_DIRTY:'true'},()=> '12.0.2').dirty).toBe(true);});
 it('does not call a missing git checkout clean',()=>{const root=fixture();expect(()=>readProvenance(root,{},()=>{throw new Error('no git');})).toThrow(/provenance|source/i);});
 it('packages verified payloads with archive hashes and no other edition',()=>{const root=fixture();const {directory}=build(root);const result=packageEdition({directory,outputDirectory:join(root,'artifacts'),entries});expect(existsSync(result.archive)).toBe(true);expect(readFileSync(result.checksum,'utf8')).toMatch(/^[a-f0-9]{64}  ops-toolbox-airgap-/);const paths=execFileSync('tar',['-tzf',result.archive],{encoding:'utf8'});expect(paths).toContain('./assets/app.js');expect(paths).toContain('./LICENSES/');expect(paths).not.toContain('/full/');expect(paths).not.toContain('dns-lookup/index.html');});
 it('refuses distributable naming for dirty source unless explicitly requested as development',()=>{const root=fixture();const {directory}=build(root,'airgap',{provenance:{...source,dirty:true}});expect(()=>packageEdition({directory,outputDirectory:join(root,'artifacts'),entries})).toThrow(/dirty/i);const result=packageEdition({directory,outputDirectory:join(root,'artifacts'),entries,allowDirty:true});expect(result.archive).toContain('-dirty');});
});

describe('additional artifact boundaries',()=>{
 it('rechecks compatibility output before replacement if another edition appears during compilation',()=>{const root=fixture();expect(()=>build(root,'full',{compatibility:true,run:(command,args,options)=>{const result=fakeRun(command,args,options);if(command==='python3'&&args[0]!=='-c'){mkdirSync(join(root,'dist/airgap'),{recursive:true});writeFileSync(join(root,'dist/airgap/keep'),'preserve');}return result;}})).toThrow(/edition subdirectories/);expect(readFileSync(join(root,'dist/airgap/keep'),'utf8')).toBe('preserve');});
 it.each(['html-script','css-import'])('rejects an active external %s resource',kind=>{const root=fixture();const {directory}=build(root);if(kind==='html-script')writeFileSync(join(directory,'index.html'),readFileSync(join(directory,'index.html'),'utf8')+'<script src="https://unexpected.example/a.js"></script>');else writeFileSync(join(directory,'assets/font.css'),'@import url("https://unexpected.example/font.css");');writeEditionManifest({directory,entries,edition:'airgap',provenance:source});expect(()=>verifyEdition({directory,entries})).toThrow(/external request/);});
 it('validates the recorded admission rule',()=>{const root=fixture();const {directory}=build(root);const path=join(directory,'edition-manifest.json');const m=JSON.parse(readFileSync(path));m.admissionRule='all tools are offline';writeFileSync(path,JSON.stringify(m));expect(()=>verifyEdition({directory,entries})).toThrow(/admission/i);});
 it('copies Sentinel attribution and preserves wordlist attribution independent of npm',()=>{const root=fixture();const {directory}=build(root);mkdirSync(join(root,'src/styles'),{recursive:true});writeFileSync(join(root,'src/styles/sentinel-attribution.md'),'MIT License\nSentinel attribution');writeFileSync(join(directory,'module-inventory.json'),JSON.stringify([{fileName:'assets/app.js',modules:['src/lib/wordlist.js','src/lib/wordlist-eff-long.js','src/lib/wordlist-diceware.js']}]));bundleNotices(root,directory);expect(readFileSync(join(directory,'LICENSES/Sentinel-attribution.md'),'utf8')).toContain('MIT License');const notices=readFileSync(join(directory,'LICENSES/wordlists-NOTICE.txt'),'utf8');expect(notices).toContain('Electronic Frontier Foundation');expect(notices).toContain('Arnold G. Reinhold');expect(notices).toContain('creativecommons.org/licenses/by/4.0/');});
});

it.each(['new WebSocket("wss://external.example/socket")','fetch("//external.example/query")','import("https://external.example/module.js")'])('rejects explicit remote runtime mechanism %s',code=>{const root=fixture();const {directory}=build(root);writeFileSync(join(directory,'assets/app.js'),code);writeEditionManifest({directory,entries,edition:'airgap',provenance:source});expect(()=>verifyEdition({directory,entries})).toThrow(/external request/);});

describe('explicit unverified container provenance',()=>{
 it('allows only an explicit unknown/dirty source pair for a development smoke image',()=>{const root=fixture();const value=readProvenance(root,{OPS_SOURCE_SHA:'unknown',OPS_SOURCE_DIRTY:'true'},()=> '12.0.2');expect(value).toMatchObject({sha:null,dirty:true,unverified:true});expect(()=>readProvenance(root,{OPS_SOURCE_SHA:'unknown',OPS_SOURCE_DIRTY:'false'},()=> '12.0.2')).toThrow(/source|dirty/i);});
 it('keeps unknown source visible in the manifest and rejects packaging even with allow-dirty',()=>{const root=fixture();const {directory}=build(root,'full',{provenance:{...source,sha:null,dirty:true,unverified:true}});const report=verifyEdition({directory,entries});expect(report.source).toEqual({sha:null,dirty:true,unverified:true});expect(()=>packageEdition({directory,entries,outputDirectory:join(root,'artifacts'),allowDirty:true})).toThrow(/unverified/i);});
 it.each([{sha:null,dirty:false,unverified:true},{sha:source.sha,dirty:true,unverified:true},{sha:null,dirty:true}])('rejects inconsistent unknown source state %j',state=>{const root=fixture();expect(()=>build(root,'full',{provenance:{...source,...state}})).toThrow(/provenance/i);});
});


describe('source stability during compilation',()=>{
 it.each(['revision','dirty state','lockfile'])('rejects a changed %s and preserves both prior editions',change=>{
  vi.stubEnv('OPS_SOURCE_SHA',undefined);vi.stubEnv('OPS_SOURCE_DIRTY',undefined);
  const root=fixture();build(root,'full');build(root);
  const before=['full','airgap'].map(edition=>readFileSync(join(root,'dist',edition,'SHA256SUMS'),'utf8'));
  let sha=source.sha,status='';
  const run=(command,args,options)=>{
   if(command==='git')return args[0]==='rev-parse'?sha:status;
   if(command==='npm')return '12.0.2';
   const result=fakeRun(command,args,options);
   if(command==='python3'&&args[0]!=='-c'){
    if(change==='revision')sha='c'.repeat(40);
    if(change==='dirty state')status=' M src/App.jsx';
    if(change==='lockfile')writeFileSync(join(root,'package-lock.json'),'changed during compilation');
   }
   return result;
  };
  expect(()=>build(root,'airgap',{provenance:undefined,run})).toThrow(/source changed during build/i);
  expect(['full','airgap'].map(edition=>readFileSync(join(root,'dist',edition,'SHA256SUMS'),'utf8'))).toEqual(before);
  expect(existsSync(join(root,'.generated/editions/airgap'))).toBe(false);
 });
 it('accepts unchanged Git provenance after resampling',()=>{
  vi.stubEnv('OPS_SOURCE_SHA',undefined);vi.stubEnv('OPS_SOURCE_DIRTY',undefined);
  const root=fixture();let revisionReads=0;
  const run=(command,args,options)=>{
   if(command==='git'){if(args[0]==='rev-parse'){revisionReads++;return source.sha;}return '';}
   if(command==='npm')return '12.0.2';
   return fakeRun(command,args,options);
  };
  const {directory}=build(root,'airgap',{provenance:undefined,run});
  expect(revisionReads).toBe(2);
  expect(verifyEdition({directory,entries}).source).toEqual({sha:source.sha,dirty:false});
 });
 it('does not require Git for explicit container provenance',()=>{
  vi.stubEnv('OPS_SOURCE_SHA',source.sha);vi.stubEnv('OPS_SOURCE_DIRTY','false');
  const root=fixture();
  const run=(command,args,options)=>command==='npm'?'12.0.2':fakeRun(command,args,options);
  const {directory}=build(root,'airgap',{provenance:undefined,run});
  expect(verifyEdition({directory,entries}).source).toEqual({sha:source.sha,dirty:false});
 });
});


describe('archive publication safety',()=>{
 it.each([
  [posix,'/payload','/payload',true], [posix,'/payload','/payload/archives',true],
  [posix,'/payload','/payload-other',false], [posix,'/payload','/archives',false],
  [win32,'C:\\payload','C:\\payload',true], [win32,'C:\\payload','C:\\payload\\archives',true],
  [win32,'C:\\payload','C:\\payload-other',false], [win32,'C:\\payload','D:\\archives',false],
  [win32,'C:\\Payload','c:\\payload\\archives',true],
 ])('checks native path containment (%s, %s, %s)',(paths,payload,output,inside)=>{
  expect(isWithinPayload(payload,output,paths)).toBe(inside);
 });
 it('rejects archives inside the verified payload before creating output',()=>{
  const root=fixture();const {directory}=build(root);const outputDirectory=join(directory,'archives');
  expect(()=>packageEdition({directory,outputDirectory,entries})).toThrow(/outside the payload/);
  expect(existsSync(outputDirectory)).toBe(false);
 });
 it.each([false,true])('leaves no partial publication after tar failure (existing archive: %s)',existing=>{
  const root=fixture();const {directory}=build(root);const outputDirectory=join(root,'artifacts');
  const prior=existing?packageEdition({directory,outputDirectory,entries}):null;
  const before=prior?[readFileSync(prior.archive),readFileSync(prior.checksum)]:null;
  const failTar=(_command,args)=>{writeFileSync(args[args.indexOf('-czf')+1],'incomplete archive');throw new Error('tar failed');};
  expect(()=>packageEdition({directory,outputDirectory,entries,run:failTar})).toThrow('tar failed');
  expect(readdirSync(outputDirectory).sort()).toEqual(prior?[prior.archive,prior.checksum].map(p=>p.split('/').at(-1)).sort():[]);
  if(prior){expect(readFileSync(prior.archive)).toEqual(before[0]);expect(readFileSync(prior.checksum)).toEqual(before[1]);}
 });
});


describe('physical archive boundaries and cleanup failures',()=>{
 it.each(['direct','ancestor'])('rejects a %s symlink into the payload without changing it',kind=>{
  const root=fixture();const {directory}=build(root);
  const link=join(root,'payload-link');symlinkSync(directory,link,'dir');
  const outputDirectory=kind==='direct'?link:join(link,'new','archives');
  const before=readdirSync(directory).sort();const run=vi.fn();
  expect(()=>packageEdition({directory,outputDirectory,entries,run})).toThrow(/outside the payload/);
  expect(run).not.toHaveBeenCalled();expect(readdirSync(directory).sort()).toEqual(before);
  expect(verifyEdition({directory,entries}).edition).toBe('airgap');
 });
 it('allows a symlink to an outside directory and a symlinked payload path',()=>{
  const root=fixture();const {directory}=build(root);const outside=join(root,'archives');mkdirSync(outside);
  const outLink=join(root,'archive-link'),payloadLink=join(root,'payload-link');
  symlinkSync(outside,outLink,'dir');symlinkSync(directory,payloadLink,'dir');
  const result=packageEdition({directory:payloadLink,outputDirectory:join(outLink,'nested'),entries});
  expect(existsSync(result.archive)).toBe(true);expect(existsSync(result.checksum)).toBe(true);
  expect(verifyEdition({directory,entries}).edition).toBe('airgap');
 });
 it.skipIf(process.platform==='win32'||process.getuid?.()===0)('retains the tar failure and cleanup failure when staging cannot be removed',()=>{
  const root=fixture();const {directory}=build(root);let staging;
  const original=new Error('tar failed before completion');
  const failTar=(_command,args)=>{const archive=args[args.indexOf('-czf')+1];staging=dirname(archive);writeFileSync(archive,'partial');chmodSync(staging,0o500);throw original;};
  try {
   let observed;try{packageEdition({directory,outputDirectory:join(root,'archives'),entries,run:failTar});}catch(error){observed=error;}
   expect(observed.message).toContain('tar failed before completion');
   expect(observed.message).toContain('cleanup');expect(observed.cause).toBe(original);
   expect(observed.errors).toHaveLength(2);expect(observed.errors[1].code).toMatch(/EACCES|EPERM/);
  } finally {if(staging)chmodSync(staging,0o700);}
 });
});

describe('publication rename and cleanup outcomes',()=>{
 const archiveName=`ops-toolbox-airgap-${source.sha}.tar.gz`;

 it.each([false,true])('does not publish or replace the archive if its sidecar cannot be written (existing: %s)',existing=>{
  const root=fixture();const {directory}=build(root);const outputDirectory=join(root,'artifacts');
  mkdirSync(outputDirectory);
  const archive=join(outputDirectory,archiveName),checksum=archive+'.sha256';
  mkdirSync(checksum);
  if(existing)writeFileSync(archive,'prior archive');
  expect(()=>packageEdition({directory,outputDirectory,entries})).toThrow();
  if(existing)expect(readFileSync(archive).equals(Buffer.from('prior archive'))).toBe(true);
  else expect(existsSync(archive)).toBe(false);
  expect(readdirSync(outputDirectory).sort()).toEqual(existing?[archiveName,archiveName+'.sha256']:[archiveName+'.sha256']);
 });

 it.each([false,true])('restores sidecar state if the final archive rename fails (existing: %s)',existing=>{
  const root=fixture();const {directory}=build(root);const outputDirectory=join(root,'artifacts');
  const archive=join(outputDirectory,archiveName),checksum=archive+'.sha256';
  mkdirSync(archive,{recursive:true}); // A directory cannot be replaced by the staged file.
  if(existing)writeFileSync(checksum,'prior checksum');
  expect(()=>packageEdition({directory,outputDirectory,entries})).toThrow();
  if(existing)expect(readFileSync(checksum,'utf8')).toBe('prior checksum');
  else expect(existsSync(checksum)).toBe(false);
  expect(readdirSync(outputDirectory).sort()).toEqual(existing?[archiveName,archiveName+'.sha256']:[archiveName]);
 });

 it.each([false,true])('retries a transient sidecar rollback lock (existing: %s)',existing=>{
  const root=fixture();const {directory}=build(root);const outputDirectory=join(root,'artifacts');
  const archive=join(outputDirectory,archiveName),checksum=archive+'.sha256';
  mkdirSync(outputDirectory);
  if(existing){writeFileSync(archive,'prior archive');writeFileSync(checksum,'prior checksum');}
  const publicationError=Object.assign(new Error('archive destination blocked'),{code:'EACCES'});
  let failed=false,locks=0;
  fsFault.rename=(from,to)=>{
   if(to===archive){failed=true;throw publicationError;}
   if(failed&&(from===checksum||to===checksum)&&++locks===1)throw Object.assign(new Error('transient lock'),{code:'EBUSY'});
  };
  try {
   let error;try{packageEdition({directory,outputDirectory,entries});}catch(value){error=value;}
   expect(error).toBe(publicationError);
   expect(locks).toBe(2);
   if(existing)expect(readFileSync(checksum,'utf8')).toBe('prior checksum');
   else expect(existsSync(checksum)).toBe(false);
   expect(readdirSync(outputDirectory).sort()).toEqual(existing?[archiveName,archiveName+'.sha256']:[]);
  } finally {fsFault.rename=null;}
 });

 it.each([false,true])('preserves staging and reports the destination if rollback is blocked (existing: %s)',existing=>{
  const root=fixture();const {directory}=build(root);const outputDirectory=join(root,'artifacts');
  const archive=join(outputDirectory,archiveName),checksum=archive+'.sha256';
  mkdirSync(outputDirectory);
  if(existing){writeFileSync(archive,'prior archive');writeFileSync(checksum,'prior checksum');}
  const publicationError=Object.assign(new Error('archive destination blocked'),{code:'EACCES'});
  const rollbackError=Object.assign(new Error('sidecar lock persists'),{code:'EPERM'});
  let failed=false,locks=0;
  fsFault.rename=(from,to)=>{
   if(to===archive){failed=true;throw publicationError;}
   if(failed&&(from===checksum||to===checksum)){locks++;throw rollbackError;}
  };
  try {
   let error;try{packageEdition({directory,outputDirectory,entries});}catch(value){error=value;}
   expect(error).toBeInstanceOf(AggregateError);
   expect(error.errors).toEqual([publicationError,rollbackError]);expect(error.cause).toBe(publicationError);
   expect(error.message).toContain('The new checksum remains at '+checksum);
   expect(error.message).toContain('archive was not replaced');
   expect(locks).toBe(4);
   expect(readFileSync(checksum,'utf8')).toMatch(/^[a-f0-9]{64}  /);
   const staging=readdirSync(outputDirectory).find(name=>name.startsWith('.ops-package-'));
   expect(staging).toBeTruthy();
   if(existing){
    expect(readFileSync(archive,'utf8')).toBe('prior archive');
    expect(readFileSync(join(outputDirectory,staging,'previous.sha256'),'utf8')).toBe('prior checksum');
   }else expect(existsSync(archive)).toBe(false);
  } finally {fsFault.rename=null;}
 });

 it.skipIf(process.platform==='win32'||process.getuid?.()===0)('reports that publication completed if only staging cleanup fails',()=>{
  const root=fixture();const {directory}=build(root);const outputDirectory=join(root,'artifacts');
  let nested;
  const run=(command,args,options)=>{
   execFileSync(command,args,options);
   nested=join(dirname(args[args.indexOf('-czf')+1]),'permission-fixture');
   mkdirSync(nested);writeFileSync(join(nested,'locked'),'staging test');chmodSync(nested,0o500);
  };
  try {
   expect(()=>packageEdition({directory,outputDirectory,entries,run})).toThrow(/archive and checksum published.*staging cleanup failed/i);
   const result=execFileSync('sha256sum',['--check',archiveName+'.sha256'],{cwd:outputDirectory,encoding:'utf8'});
   expect(result).toContain(archiveName+': OK');
  } finally {if(nested)chmodSync(nested,0o700);}
 });
});
