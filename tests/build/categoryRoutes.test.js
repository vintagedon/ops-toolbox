// @vitest-environment node
/** @file Generated category metadata is complete, selected-registry-only and independent of dist/. */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prerender } from '../../scripts/prerender.mjs';
import { generateMeta } from '../../scripts/generate-meta.mjs';
const entry=(id,category)=>({id,path:id,name:id,description:`Use ${id}`,category,processingMode:'local',offlineCapable:true});
const entries=[entry('one','Data'),entry('two','Networking'),entry('three','Security'),entry('four','Developer')];
const template='<!doctype html><title>Initial</title><meta name="description" content="Initial"><link rel="canonical" href="https://opstoolbox.dev/"><!-- begin social cards -->old<!-- end social cards -->';
function withOutput(fn){const dist=mkdtempSync(join(tmpdir(),'ops-category-'));try{writeFileSync(join(dist,'index.html'),template);fn(dist);}finally{rmSync(dist,{recursive:true,force:true});}}
describe('category output parity',()=>{
 it('emits every category with specific title, canonical and descriptive social metadata',()=>withOutput(dist=>{
  prerender({dist,entries}); generateMeta({dist,entries});
  const sitemap=readFileSync(join(dist,'sitemap.xml'),'utf8');
  expect(readdirSync(join(dist,'category')).sort()).toEqual(['data','developer','networking','security']);
  for(const [slug,label] of [['data','Data'],['developer','Developer'],['networking','Networking'],['security','Security']]){
   const html=readFileSync(join(dist,'category',slug,'index.html'),'utf8');
   expect(html).toContain(`<title>${label} tools — Ops Toolbox</title>`);
   expect(html).toContain(`<link rel="canonical" href="https://opstoolbox.dev/category/${slug}">`);
   expect(html).toContain(`Browse 1 ${label.toLowerCase()} tool`);
   expect(html).toContain(`property="og:url" content="https://opstoolbox.dev/category/${slug}"`);
   expect(sitemap).toContain(`<loc>https://opstoolbox.dev/category/${slug}</loc>`);
  }
  expect((sitemap.match(/<loc>/g)||[]).length).toBe(10);
 }));
 it('derives counts and categories from selected entries, with no excluded tool leakage',()=>withOutput(dist=>{
  prerender({dist,entries:[entries[0]]});generateMeta({dist,entries:[entries[0]]});
  expect(readdirSync(join(dist,'category'))).toEqual(['data']);
  const llms=readFileSync(join(dist,'llms.txt'),'utf8');
  expect(llms).toContain('1 tool for IT operations and development. 1 supports local, disconnected processing.');expect(llms).toContain('/category/data');
  expect(llms).not.toContain('/two');expect(llms).not.toContain('/category/networking');
  expect(readFileSync(join(dist,'index.html'),'utf8')).toContain('1 tool for IT operations and development. 1 supports local, disconnected processing.');
 }));
 it('escapes registry text in generated HTML',()=>withOutput(dist=>{
  prerender({dist,entries:[{...entries[0],name:'A & B < C',description:'Use "quotes" & text'}]});
  const html=readFileSync(join(dist,'one','index.html'),'utf8');
  expect(html).toContain('A &amp; B &lt; C');expect(html).toContain('Use &quot;quotes&quot; &amp; text');
 }));
});
