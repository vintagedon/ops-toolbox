/** @file Edition admission, neutral excluded routes and preserved starting inventory. */
import {describe,it,expect} from 'vitest';
import {selectEdition} from '../../src/lib/editionManifest.js';
import {toolRegistry} from '../../src/lib/toolRegistry.js';
import {isLocalOnly} from '../../src/lib/toolFilters.js';
const entry=(overrides={})=>({id:'local',path:'local',name:'Local',description:'Local utility',category:'Data',processingMode:'local',offlineCapable:true,componentPath:'./tools/Local',...overrides});
const startingInventory=[
  {
    "id": "subnet-calculator",
    "path": "subnet-calculator",
    "category": "Networking"
  },
  {
    "id": "cidr-expander",
    "path": "cidr-expander",
    "category": "Networking"
  },
  {
    "id": "jwt-decoder",
    "path": "jwt-decoder",
    "category": "Security"
  },
  {
    "id": "password-generator",
    "path": "password-generator",
    "category": "Security"
  },
  {
    "id": "ssh-keygen",
    "path": "ssh-keygen",
    "category": "Security"
  },
  {
    "id": "x509-parser",
    "path": "x509-parser",
    "category": "Security"
  },
  {
    "id": "file-hash-calculator",
    "path": "file-hash-calculator",
    "category": "Security"
  },
  {
    "id": "bcrypt-hash-verifier",
    "path": "bcrypt-hash-verifier",
    "category": "Security"
  },
  {
    "id": "json-yaml",
    "path": "json-yaml",
    "category": "Data"
  },
  {
    "id": "base64",
    "path": "base64",
    "category": "Data"
  },
  {
    "id": "json-diff",
    "path": "json-diff",
    "category": "Data"
  },
  {
    "id": "csv-to-json",
    "path": "csv-to-json",
    "category": "Data"
  },
  {
    "id": "sql-formatter",
    "path": "sql-formatter",
    "category": "Data"
  },
  {
    "id": "text-transformer",
    "path": "text-transformer",
    "category": "Data"
  },
  {
    "id": "mermaid-renderer",
    "path": "mermaid-renderer",
    "category": "Developer"
  },
  {
    "id": "url-parser",
    "path": "url-parser",
    "category": "Developer"
  },
  {
    "id": "useragent-decoder",
    "path": "useragent-decoder",
    "category": "Developer"
  },
  {
    "id": "chmod-calculator",
    "path": "chmod-calculator",
    "category": "Developer"
  },
  {
    "id": "url-encoder",
    "path": "url-encoder",
    "category": "Developer"
  },
  {
    "id": "cron-parser",
    "path": "cron-parser",
    "category": "Developer"
  },
  {
    "id": "regex-tester",
    "path": "regex-tester",
    "category": "Developer"
  },
  {
    "id": "ascii-banner",
    "path": "ascii-banner",
    "category": "Developer"
  },
  {
    "id": "uuid-generator",
    "path": "uuid-generator",
    "category": "Developer"
  },
  {
    "id": "epoch-time",
    "path": "epoch-time",
    "category": "Developer"
  },
  {
    "id": "markdown-previewer",
    "path": "markdown-previewer",
    "category": "Developer"
  }
];
describe('edition selection',()=>{
 it.each([['local',true,true],['local',false,false],['remote',true,false],['remote',false,false],['hybrid',true,false],['hybrid',false,false]])('admits %s/%s to airgap exactly when local-only=%s',(processingMode,offlineCapable,admitted)=>{
  const tool=entry({processingMode,offlineCapable});
  expect(selectEdition([tool],'full').entries).toEqual([tool]);
  expect(selectEdition([tool],'airgap').entries).toEqual(admitted?[tool]:[]);
  expect(isLocalOnly(tool)).toBe(admitted);
 });
 it.each([{processingMode:undefined},{processingMode:'LOCAL'},{offlineCapable:undefined},{offlineCapable:'true'},{name:undefined}])('fails closed before filtering invalid metadata %j',overrides=>{for(const edition of ['full','airgap'])expect(()=>selectEdition([entry(overrides)],edition)).toThrow();});
 it.each(['','offline','FULL',null])('rejects unknown edition %s',edition=>expect(()=>selectEdition([],edition)).toThrow(/edition/i));
 it('preserves order and inputs, omits empty categories, and emits only neutral excluded descriptors',()=>{
  const local=Object.freeze(entry());const remote=Object.freeze(entry({id:'connected',path:'connected',name:'Secret provider label',category:'Networking',processingMode:'remote',offlineCapable:false}));const entries=Object.freeze([remote,local]);
  const selected=selectEdition(entries,'airgap');
  expect(selected.entries).toEqual([local]);expect(selected.categories).toEqual([{category:'Data',slug:'data',path:'/category/data'}]);
  expect(selected.excludedRoutes).toEqual([{path:'connected',state:'edition-unavailable'}]);expect(selected.localCount).toBe(1);expect(entries).toEqual([remote,local]);
  expect(selectEdition(entries,'full').excludedRoutes).toEqual([]);
 });
 it('preserves every starting tool identity and adds exactly one full-only DNS route',()=>{
  expect(toolRegistry.filter(t=>t.id!=='dns-lookup').map(({id,path,category})=>({id,path,category}))).toEqual(startingInventory);
  const full=selectEdition(toolRegistry,'full'),airgap=selectEdition(toolRegistry,'airgap');
  expect(full.entries).toHaveLength(startingInventory.length+1);expect(airgap.entries.map(t=>t.id)).toEqual(startingInventory.map(t=>t.id));
  expect(full.entries.filter(t=>t.id==='dns-lookup')).toEqual([expect.objectContaining({path:'dns-lookup',category:'Networking',processingMode:'remote',offlineCapable:false})]);
  expect(airgap.excludedRoutes).toEqual([{path:'dns-lookup',state:'edition-unavailable'}]);
 });
});
