/**
 * @file vite.config.js
 * @description Build-selected registry and lazy imports, with an emitted module inventory.
 * @license MIT
 */
import {defineConfig} from 'vite';
import {configDefaults} from 'vitest/config';
import react from '@vitejs/plugin-react';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname, isAbsolute, relative, resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {toolRegistry} from './src/lib/toolRegistry.js';
import {selectEdition} from './src/lib/editionManifest.js';

const root=fileURLToPath(new URL('.',import.meta.url));
const registryPath=resolve(root,'src/lib/toolRegistry.js');
const registryId='\0ops:registry', componentsId='\0ops:components', editionId='\0ops:edition';
let selection=selectEdition(toolRegistry,process.env.OPS_EDITION??'full');

function moduleName(id) {
  const normalized=id.replaceAll('\\','/');
  if(normalized.includes('/node_modules/'))return 'node_modules/'+normalized.split('/node_modules/').slice(1).join('/node_modules/');
  if(normalized.startsWith(root))return relative(root,id).replaceAll('\\','/');
  if(normalized.startsWith('\0'))return 'virtual:'+normalized.slice(1);
  return isAbsolute(id)?'external:'+normalized.split('/').at(-1):normalized;
}

const editions={
  name:'ops-edition-selection', enforce:'pre',
  configureServer(server){
    // Vitest disables Vite HMR and watches only the config file for restarts.
    // A registry edit changes all virtual modules, so restart that server as one unit.
    if(server.config.server.hmr===false)server.watcher.on('change',file=>{
      if(resolve(file)===registryPath)void server.restart().catch(error=>server.config.logger.error(error.message,{error}));
    });
  },
  async buildStart(){
    // A build watcher keeps this config alive: resample the data, not Node's first import.
    const revision=createHash('sha256').update(readFileSync(registryPath)).digest('hex');
    const fresh=await import(`${pathToFileURL(registryPath).href}?ops-registry=${revision}`);
    selection=selectEdition(fresh.toolRegistry,process.env.OPS_EDITION??'full');
  },
  resolveId(source,importer){
    if(source==='virtual:tool-components')return componentsId;
    if(source==='virtual:edition')return editionId;
    if(!importer||!/(?:^|\/)toolRegistry(?:\.js)?$/.test(source))return;
    const target=source.startsWith('/src/')?resolve(root,source.slice(1)):resolve(dirname(importer),source);
    if(target.replace(/\.js$/,'')===registryPath.replace(/\.js$/,''))return registryId;
  },
  load(id){
    // Each virtual module must be invalidated when capability or component metadata changes.
    if([registryId,componentsId,editionId].includes(id))this.addWatchFile(registryPath);
    if(id===registryId){
      // Retain canonical query helpers verbatim; substitute only their selected data.
      const source=readFileSync(registryPath,'utf8');
      const declaration=/export const toolRegistry = \[[\s\S]*?\n\];/g;
      if([...source.matchAll(declaration)].length!==1)throw new Error('Canonical registry declaration must be unique');
      return source.replace(declaration,()=>`export const toolRegistry = ${JSON.stringify(selection.entries)};`);
    }
    if(id===componentsId){
      const imports=selection.entries.map(tool=>{
        if(!/^\.\/tools\/[A-Za-z0-9_/-]+$/.test(tool.componentPath)||tool.componentPath.includes('..'))throw new Error(`Invalid component path: ${tool.id}`);
        return `${JSON.stringify(tool.id)}:lazy(()=>import(${JSON.stringify('/src/'+tool.componentPath.slice(2))}))`;
      });
      return `import {lazy} from 'react';export default {${imports.join(',')}};`;
    }
    if(id===editionId)return `export const edition=${JSON.stringify(selection.edition)};export const excludedRoutes=${JSON.stringify(selection.excludedRoutes)};`;
  },
  generateBundle(_options,bundle){
    const inventory=Object.values(bundle).filter(item=>item.type==='chunk').map(chunk=>({fileName:chunk.fileName,modules:Object.keys(chunk.modules).map(moduleName).sort()}));
    // Include CSS/font inputs eliminated from JS chunks by asset extraction.
    inventory.push({fileName:'index.html',modules:[...this.getModuleIds()].map(moduleName).sort()});
    this.emitFile({type:'asset',fileName:'module-inventory.json',source:JSON.stringify(inventory,null,2)+'\n'});
  },
};

export default defineConfig({
  plugins:[editions,react()],
  base:'/',
  test:{environment:'jsdom',globals:true,setupFiles:'./tests/setup.js',exclude:[...configDefaults.exclude,'tests/editions/releaseEditions.test.js','tests/editions/subnetPlanner.test.js']},
});
