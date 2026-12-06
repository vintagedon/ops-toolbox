/**
 * @file mermaidSourcePolicy.js
 * @description Reject automatic resources before Mermaid creates its live SVG/HTML measurement tree.
 * @license MIT
 */
import {version as installedMermaidVersion} from 'mermaid/package.json';

// The internal database adapter below is reviewed against this exact installed
// parser. A dependency update must review this contract and its real-parser tests.
export const SUPPORTED_MERMAID_VERSION='12.3.0';
export const MERMAID_MAX_TEXT_SIZE=50_000;
const renderQueues=new WeakMap();

const raster = /^data:image\/(?:png|gif|jpe?g|webp|avif|bmp|x-icon);base64,[a-z0-9+/=\s]+$/i;
const fragment = /^#[A-Za-z_][\w:.-]*$/;
const paintAttributes=new Set(['style','fill','stroke','filter','clip-path','mask','marker','marker-start','marker-mid','marker-end','cursor','color-profile']);
const fragmentProperties=new Set(['fill','stroke','filter','clip-path','mask','marker','marker-start','marker-mid','marker-end']);
const cssKeys=new Set(['themeCSS','themeVariables','fontFamily','altFontFamily','style','styles','classDef','classDefs','cssStyles']);
const cssName=/^(?:\\[\da-f]{1,6}[\t\n\r\f ]?|\\[^\n\r\f]|[-_a-z\d\u0080-\uffff])+/i;
const fail = () => { throw new Error('This diagram contains an automatic resource request. Use embedded raster images or same-document SVG references.'); };
const assertImage = value => { if (typeof value !== 'string' || !raster.test(value.trim())) fail(); };
const assertReference = (value,allowFragment=true) => { if (!(allowFragment&&fragment.test(value.trim())) && !raster.test(value.trim())) fail(); };

/** CSS escapes are decoded before inspecting resource functions; no stylesheet is attached. */
function cssText(value) {
  return value.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\\\r?\n/g, '')
    .replace(/\\([\da-f]{1,6})[\t\n\r\f ]?|\\([^\n\r\f])/gi, (_,hex,char) => {
      if (!hex) return char;
      const code=parseInt(hex,16);
      return code && code<=0x10ffff ? String.fromCodePoint(code) : '\ufffd';
    });
}

function afterCssString(css,start) {
  const quote=css[start];
  for(let end=start+1;end<css.length;end++) {
    if(css[end]==='\\'){end++;continue;}
    if(css[end]===quote)return end+1;
  }
  fail();
}

function cssFunctionEnd(css,opening) {
  let depth=1;
  for(let index=opening+1;index<css.length;index++) {
    if(css[index]==='"'||css[index]==="'")index=afterCssString(css,index)-1;
    else if(css[index]==='\\')index++;
    else if(css[index]==='(')depth++;
    else if(css[index]===')' && --depth===0)return index;
  }
  fail();
}

function cssReference(value) {
  let reference=value.trim();
  if((reference.startsWith('"')&&reference.endsWith('"'))||(reference.startsWith("'")&&reference.endsWith("'")))reference=reference.slice(1,-1);
  return cssText(reference);
}

function assertImageSet(value) {
  let index=0;
  while(index<value.length) {
    while(/\s/.test(value[index]??'') && index<value.length)index++;
    if(value[index]==='"'||value[index]==="'") {
      const end=afterCssString(value,index);
      assertImage(cssReference(value.slice(index,end)));index=end;
    } else {
      const name=value.slice(index).match(cssName)?.[0];
      const functionName=name&&cssText(name).toLowerCase();
      const gradient=/^(?:repeating-)?(?:linear|radial|conic)-gradient$/.test(functionName??'');
      if(!name || (functionName!=='url'&&!gradient))fail();
      index+=name.length;
      while(/\s/.test(value[index]??'') && index<value.length)index++;
      if(value[index]!=='(')fail();
      const end=cssFunctionEnd(value,index);
      if(gradient)assertCss(value.slice(index+1,end));
      else assertImage(cssReference(value.slice(index+1,end)));
      index=end+1;
    }
    // Only inert density/resolution and MIME descriptors follow a raster URL.
    while(index<value.length) {
      const rest=value.slice(index);
      const descriptor=rest.match(/^\s+(?:\d*\.?\d+(?:x|dppx|dpi|dpcm)|type\(\s*(['"])image\/[a-z0-9.+-]+\1\s*\))/i)?.[0];
      if(descriptor){index+=descriptor.length;continue;}
      const separator=rest.match(/^\s*,\s*/)?.[0];
      if(separator){index+=separator.length;break;}
      if(!rest.trim()){index=value.length;break;}
      fail();
    }
  }
}

function assertSourceSet(value) {
  let remaining=value.trim();
  while(remaining) {
    const candidate=remaining.match(/^(data:image\/(?:png|gif|jpe?g|webp|avif|bmp|x-icon);base64,[a-z0-9+/=]+)(?:\s+(?:\d+w|\d*\.?\d+x))?\s*(?:,\s*|$)/i);
    if(!candidate)fail();
    assertImage(candidate[1]);remaining=remaining.slice(candidate[0].length);
  }
}

function assertCss(value,initialProperty='') {
  const css=labelText(value).replace(/\/\*[\s\S]*?\*\//g,'');
  let property=initialProperty,lastName='';
  for(let index=0;index<css.length;) {
    if(css[index]==='"'||css[index]==="'"){index=afterCssString(css,index);continue;}
    if(css[index]===':')property=lastName;
    if(css[index]===';'||css[index]==='{'||css[index]==='}')property='';
    const atRule=css[index]==='@';
    if(atRule)index++;
    const token=css.slice(index).match(cssName)?.[0];
    if(!token){index++;continue;}
    const name=cssText(token).toLowerCase();
    lastName=name;
    index+=token.length;
    if(atRule && name==='import')fail();
    while(/\s/.test(css[index]??'') && index<css.length)index++;
    if(css[index]!=='(')continue;
    if(name==='image-set'||name==='-webkit-image-set') {
      const end=cssFunctionEnd(css,index);assertImageSet(css.slice(index+1,end));index=end+1;continue;
    }
    if(name!=='url'){index++;continue;}
    const end=cssFunctionEnd(css,index);
    assertReference(cssReference(css.slice(index+1,end)),fragmentProperties.has(property));index=end+1;
  }
}

/** Decode labels in an inert text element, including Mermaid's #number;/#name; syntax. */
function labelText(value) {
  const text=document.createElement('textarea');
  // Mermaid also decodes these internal placeholders in returned SVG. Raw user
  // input can contain them directly; inspection must see the eventual attribute.
  let current=value.replace(/ﬂ°°/g,'&#').replace(/ﬂ°/g,'&').replace(/¶ß/g,';');
  for(let iteration=0;iteration<8;iteration++) {
    text.innerHTML=current.replace(/(^|[^&])#(\d+|[a-z][\w]*);/gi, (_,before,entity)=>before+( /^\d+$/.test(entity) ? '&#'+entity+';' : '&'+entity+';' ));
    const next=text.value;
    if(next===current)return next;
    current=next;
  }
  // Refuse pathological nested entity encodings rather than rendering an
  // incompletely checked representation.
  fail();
}

function assertMarkup(value) {
  const decoded=labelText(value);
  // Template contents remain inert: even rejected <img> is never connected to
  // a document, including during inspection.
  const template=document.createElement('template');
  template.innerHTML=decoded;
  for(const element of template.content.querySelectorAll('*')) {
    const tag=element.localName.toLowerCase();
    if(['base','link','meta','iframe','object','embed','script','animate','animatemotion','animatetransform','set'].includes(tag)) fail();
    if(tag==='style')assertCss(element.textContent);
    for(const attribute of element.attributes) {
      const name=attribute.name.toLowerCase(), text=attribute.value;
      if(['src','poster','background'].includes(name))assertImage(text);
      if(['srcset','imagesrcset'].includes(name))assertSourceSet(text);
      if((name==='href'||name==='xlink:href') && tag!=='a') {
        if(tag==='image')assertImage(text);
        else assertReference(text);
      }
      if(name==='xml:base' || name==='ping')fail();
      // Includes SVG paint/filter attributes as well as style declarations.
      if(paintAttributes.has(name))assertCss(text,name==='style'?'':name);
    }
  }
  // Conservative inline-image admission, independent of diagram quoting.
  // The pinned Mermaid renderer uses marked.lexer with its own output function;
  // unsupported image tokens remain literal node.raw (not marked.parse HTML).
  // Real-browser edition tests pin nested/escaped/reference image literals.
  for(const match of decoded.matchAll(/!\[[^\]]*\]\(\s*<?([^\s)>]+)>?(?:\s+[^)]*)?\)/g))assertImage(match[1]);
}

function assertValues(value,cssContext=false,seen=new Set()) {
  if(typeof value==='string'){if(cssContext)assertCss(value);assertMarkup(value);return;}
  if(!value || typeof value!=='object' || seen.has(value))return;
  seen.add(value);
  if(value instanceof Map || value instanceof Set) {
    for(const entry of value.values())assertValues(entry,cssContext,seen);
    return;
  }
  for(const [key,entry] of Object.entries(value)) {
    if(key==='img' && entry)assertImage(entry);
    assertValues(entry,cssContext||cssKeys.has(key)||/styles?$/i.test(key),seen);
  }
}

function incompatibleDatabase() {
  throw new Error('Mermaid resource-policy database compatibility changed; review the pinned parser before rendering.');
}

/**
 * Mermaid 12.3.0's parser exposes decoded FlowDB maps and normalized graph data.
 * These are read BEFORE rendering, so no Image/measurement node exists yet.
 * Other diagram families retain their normal parsers; inspect any available
 * graph/label/style getters and reject an unexpected image-capable DB shape.
 */
async function assertParsedDatabase(source,mermaid,diagramType) {
  if(typeof mermaid.mermaidAPI?.getDiagramFromText!=='function')incompatibleDatabase();
  const diagram=await mermaid.mermaidAPI.getDiagramFromText(source);
  const db=diagram?.db;
  if(!db || typeof db!=='object' || typeof diagram.type!=='string' || diagram.type!==diagramType)incompatibleDatabase();
  const flow=/^(?:flowchart(?:-v2|-elk)?|agentflow|swimlanes)$/.test(diagram.type);
  if(flow && ['getVertices','getEdges','getClasses','getData'].some(name=>typeof db[name]!=='function'))incompatibleDatabase();
  if(diagram.type==='kanban' && typeof db.getData!=='function')incompatibleDatabase();
  for(const name of ['getVertices','getEdges','getClasses','getSubGraphs','getData','getDiagramTitle','getAccTitle','getAccDescription']) {
    if(typeof db[name]!=='function')continue;
    const value=db[name]();
    if(flow && (name==='getVertices'||name==='getClasses') && !(value instanceof Map))incompatibleDatabase();
    if(flow && name==='getEdges' && !Array.isArray(value))incompatibleDatabase();
    if((flow||diagram.type==='kanban') && name==='getData' && (!Array.isArray(value?.nodes)||!Array.isArray(value?.edges)))incompatibleDatabase();
    assertValues(value);
  }
}

/**
 * Public Mermaid parse validates syntax and exposes decoded frontmatter/init
 * config without inserting the renderer's live measurement nodes. Do not move
 * this check after render: image nodes start loading during render itself.
 */
export async function assertMermaidSourceLocal(source,mermaid) {
  if(source.length>MERMAID_MAX_TEXT_SIZE)throw new Error(`Diagram exceeds the maximum text size of ${MERMAID_MAX_TEXT_SIZE} characters.`);
  if(installedMermaidVersion!==SUPPORTED_MERMAID_VERSION)incompatibleDatabase();
  if(typeof mermaid?.parse!=='function')throw new Error('Mermaid parser is unavailable; resource admission cannot run.');
  assertMarkup(source);
  const parsed=await mermaid.parse(source);
  assertValues(parsed?.config);
  await assertParsedDatabase(source,mermaid,parsed?.diagramType);
}

/** Serialize the singleton parser's complete configuration/admission/render work. */
export function renderMermaidLocally(mermaid,config,source,id,isCurrent=()=>true) {
  const previous=renderQueues.get(mermaid)??Promise.resolve();
  const result=previous.then(async()=>{
    if(!isCurrent())return null;
    mermaid.initialize({...config,maxTextSize:MERMAID_MAX_TEXT_SIZE});
    await assertMermaidSourceLocal(source,mermaid);
    if(!isCurrent())return null;
    const rendered=await mermaid.render(id,source);
    return isCurrent()?rendered:null;
  });
  renderQueues.set(mermaid,result.catch(()=>{}));
  return result;
}
