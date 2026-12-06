/** @file Tests for capability admission, composed discovery and category route ownership. */
import { describe, it, expect } from 'vitest';
import { filterTools, isLocalOnly, getCategoryRoutes, validateToolEntries } from '../../src/lib/toolFilters.js';
const tool = (overrides = {}) => ({ id: 'alpha', path: 'alpha', name: 'Alpha', description: 'Format text', category: 'Data', status: 'stable', processingMode: 'local', offlineCapable: true, ...overrides });
const entries = [tool(), tool({id:'beta',path:'beta',name:'Beta',description:'Encode text',category:'Developer',processingMode:'remote'}), tool({id:'gamma',path:'gamma',name:'Gamma',description:'Inspect address',category:'Networking',offlineCapable:false})];

describe('local-only admission', () => {
  it.each([
    ['local', true, true], ['local', false, false], ['remote', true, false],
    ['remote', false, false], ['hybrid', true, false], ['hybrid', false, false],
  ])('%s / offline %s admits %s', (processingMode, offlineCapable, expected) => {
    const entry = tool({processingMode, offlineCapable});
    expect(isLocalOnly(entry)).toBe(expected);
    expect(filterTools([entry], {localOnly: true})).toHaveLength(expected ? 1 : 0);
  });
  it.each([{processingMode:undefined},{processingMode:'LOCAL'},{offlineCapable:undefined},{offlineCapable:'true'}])('rejects invalid capability metadata %j', overrides => {
    expect(() => validateToolEntries([tool(overrides)])).toThrow(/capability/i);
    expect(() => filterTools([tool(overrides)])).toThrow(/capability/i);
    expect(() => isLocalOnly(tool(overrides))).toThrow(/capability/i);
  });
});
describe('composed discovery', () => {
  it.each([['ALPHA',['alpha']],['text',['alpha','beta']],['developer',['beta']],['  ',['alpha','beta','gamma']],['missing',[]]])('searches names, descriptions and categories: %s', (query, ids) => {
    expect(filterTools(entries,{query}).map(t=>t.id)).toEqual(ids);
  });
  it('combines category, trimmed query and local-only with AND', () => {
    expect(filterTools(entries,{category:'Data',query:' TEXT ',localOnly:true}).map(t=>t.id)).toEqual(['alpha']);
    expect(filterTools(entries,{category:'Developer',query:'text',localOnly:true})).toEqual([]);
    expect(filterTools(entries,{category:'Data',query:'address'})).toEqual([]);
    expect(filterTools(entries,{category:'Unknown'})).toEqual([]);
  });
  it('keeps registry order without mutating entries or options', () => {
    const frozen=Object.freeze(entries.map(t=>Object.freeze({...t})));
    const options=Object.freeze({query:'text'});
    expect(filterTools(frozen,options)).toEqual([frozen[0],frozen[1]]);
    expect(frozen.map(t=>t.id)).toEqual(['alpha','beta','gamma']);
  });
});
describe('category routes', () => {
  it('derives ordered unique routes from supplied entries', () => {
    expect(getCategoryRoutes([...entries,tool({id:'s',path:'s',category:'Security'}),tool({id:'d',path:'d'})])).toEqual([
      {category:'Data',slug:'data',path:'/category/data'},
      {category:'Developer',slug:'developer',path:'/category/developer'},
      {category:'Networking',slug:'networking',path:'/category/networking'},
      {category:'Security',slug:'security',path:'/category/security'},
    ]);
    expect(getCategoryRoutes([])).toEqual([]);
  });
  it.each(['category','category/networking','/category/data'])('rejects reserved tool route %s', path => {
    expect(()=>getCategoryRoutes([tool({path})])).toThrow(/reserved/i);
  });
  it.each(['','   ','!!!'])('rejects empty category slug %j', category => {
    expect(()=>getCategoryRoutes([tool({category})])).toThrow(/category/i);
  });
  it('rejects distinct category labels colliding on one URL', () => {
    expect(()=>getCategoryRoutes([tool({category:'Cloud Tools'}),tool({id:'b',path:'b',category:'Cloud-tools'})])).toThrow(/collision/i);
  });
  it('rejects duplicate tool IDs and paths', () => {
    expect(()=>validateToolEntries([tool(),tool({path:'other'})])).toThrow(/duplicate/i);
    expect(()=>validateToolEntries([tool(),tool({id:'other'})])).toThrow(/duplicate/i);
  });
});

// Publication review: reject malformed discovery fields before search and unsafe output paths.
it.each([{name:undefined},{name:42},{name:'  '},{description:undefined},{description:42},{description:''}])('rejects invalid discovery text %j', overrides=>{expect(()=>validateToolEntries([tool(overrides)])).toThrow(/name|description/i);});
it.each(['../escape','a/../../escape','a/b','/absolute','a\\b','.hidden','about','a?b','a#b'])('rejects unsafe or reserved tool path %s',path=>{expect(()=>validateToolEntries([tool({path})])).toThrow(/path|route/i);});
