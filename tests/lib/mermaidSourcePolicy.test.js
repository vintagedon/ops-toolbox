/** @file Mermaid automatic-resource admission and ordinary syntax regression tests. */
import {describe,it,expect,vi,beforeEach} from 'vitest';
import mermaid from 'mermaid';
import {assertMermaidSourceLocal,renderMermaidLocally,MERMAID_MAX_TEXT_SIZE} from '../../src/lib/mermaidSourcePolicy.js';

const raster='data:image/png;base64,iVBORw0KGgo=';
beforeEach(()=>mermaid.initialize({startOnLoad:false,securityLevel:'strict'}));
const accepts=source=>assertMermaidSourceLocal(source,mermaid);
const withConfig=config=>({...mermaid,parse:async()=>({diagramType:'flowchart-v2',config})});
describe('Mermaid local-resource boundary',()=>{
  it.each([
    'flowchart TD\n A@{shape: rect, label: "Modern shape"} --> B',
    'flowchart TD\n A["Literal @{not: [valid} text"] --> B',
    'flowchart TD\n A[100%%CPU] --> B',
    'flowchart TD\n A["<span title="Literal @{not: [valid}">Label</span>"]',
    'flowchart TD\n A@{shape: rect, label: "Use url(https://docs.example) syntax"}',
    'flowchart TD\n A["<span title=\'Use url(https://docs.example) syntax\'>Documentation</span>"]',
    'flowchart TD\n A["Line one<br/>Line two"] --> B\n style A fill:#fff,stroke:#333',
    'flowchart TD\n A:::ok --> B\n classDef ok fill:#fff,color:#333',
    '---\ntitle: Ordinary title\nconfig:\n  theme: dark\n---\nflowchart TD\n A --> B',
    'sequenceDiagram\n Alice->>Bob: Hello',
    'flowchart TD\n A["https://example.invalid/reference"] --> B',
    'flowchart TD\n A["<span style=\'color:red;font-weight:bold\'>Label</span>"]',
    'flowchart TD\n A["#9829; &amp; ordinary entities"]',
    'flowchart TD\n A["<svg><rect fill=\'url(#local)\'/></svg>"]',
    'flowchart TD\n A["<svg><filter><feImage href=\'#local\'/></filter></svg>"]',
    `flowchart TD\n A@{img: "${raster}", label: "Embedded"}`,
    `flowchart TD\n A["<img src='${raster}'>"]`,
    `flowchart TD\n A["<img srcset='${raster} 1x, ${raster} 2x'>"]`,
    `flowchart TD\n A["<span style='background-image:image-set(url(${raster}) 1x)'>Local</span>"]`,
  ])('preserves ordinary/local source %s',async source=>{await expect(accepts(source)).resolves.toBeUndefined();});
  it.each([
    'flowchart TD\n A@{img: "https://example.invalid/pixel.png", label: "Image"}',
    'flowchart TD\n A@{img: "relative.png"}',
    'flowchart TD\n A@{"\\u0069mg": "https://example.invalid/pixel.png"}',
    'flowchart TD\n %% A comment with an unmatched " quote\n A@{img: "https://example.invalid/pixel.png"}',
    'flowchart TD\n A[100%%CPU] --> B@{img: "https://example.invalid/pixel.png"}',
    'flowchart TD\n A[\'%%\'] --> B@{img: "https://example.invalid/pixel.png"}',
    'flowchart TD\n A[Hello %% world] --> B@{img: "https://example.invalid/pixel.png"}',
    'flowchart TD\n A["backslash\\"] --> B@{img: "https://example.invalid/pixel.png"}',
    '---\ntitle: \'He said "hello\'\n---\nflowchart TD\n A@{img: "https://example.invalid/pixel.png"}',
    '---\ntitle: |\n  ---\n  "\n---\nflowchart TD\n A@{img: "https://example.invalid/pixel.png"}',
    'flowchart TD\n A@{img: "data:image/svg+xml;base64,PHN2Zz4="}',
    'flowchart TD\n A["<img src=\'https://example.invalid/pixel.png\'>"]',
    'flowchart TD\n A["#60;img src=https://example.invalid/pixel.png#62;"]',
    'flowchart TD\n A["&lt;img src=https://example.invalid/pixel.png&gt;"]',
    'flowchart TD\n A["<span style=\'background-image:uﬂ°°114¶ßl(https://example.invalid/pixel.png)\'>Probe</span>"]',
    'flowchart TD\n A["<svg><use href=\'//example.invalid/shape.svg#id\'/></svg>"]',
    'flowchart TD\n A["<svg><image href=\'#same-document\'/></svg>"]',
    'flowchart TD\n A["<link rel=\'stylesheet\' href=\'#same-document\'>"]',
    'flowchart TD\n A["<img srcset=\'https://example.invalid/pixel.png 2x\'>"]',
    'flowchart TD\n A["<span style=\'background:u\\72l(https://example.invalid/pixel.png)\'>Label</span>"]',
    'flowchart TD\n A["<span style=\'background-image:url(#same-document)\'>Label</span>"]',
    'flowchart TD\n A["<span style=\'cursor:url(#same-document),auto\'>Label</span>"]',
    'flowchart TD\n A["<svg><rect fill=\'url(https://example.invalid/p.svg#x)\'/></svg>"]',
    'flowchart TD\n A["`![image](https://example.invalid/pixel.png)`"]',
  ])('rejects automatic resources before render %s',async source=>{await expect(accepts(source)).rejects.toThrow(/automatic resource/i);});
  it.each([
    'flowchart TD\n A\n style A fill:url(https://example.invalid/p.svg)',
    'flowchart TD\n A:::remote\n classDef remote fill:u\\72l(//example.invalid/p.svg)',
  ])('retains parser rejection of invalid style syntax %s',async source=>{await expect(accepts(source)).rejects.toThrow(/Parse error/);});
  it.each([
    '@import "https://example.invalid/style.css";',
    '@\\69mport "//example.invalid/style.css";',
    '.node { background: image-set("https://example.invalid/p.png" 1x); }',
    '.node { fill: u\\72l(https://example.invalid/p.svg); }',
    '.node { fill: uﬂ°°114¶ßl(https://example.invalid/p.svg); }',
  ])('rejects decoded custom config CSS %s',async themeCSS=>{
    await expect(assertMermaidSourceLocal('flowchart TD\n A --> B',withConfig({themeCSS}))).rejects.toThrow(/automatic resource/i);
  });
  it('checks decoded metadata label styles',async()=>{
    await expect(accepts('flowchart TD\n A@{label: "<span style=\\\"background:url(https://example.invalid/p.png)\\\">X</span>"}')).rejects.toThrow(/automatic resource/i);
  });
  it('allows CSS strings that only discuss resource syntax',async()=>{
    await expect(assertMermaidSourceLocal('flowchart TD\n A --> B',withConfig({themeCSS:'.node::after {content:"url(https://docs.example)";}'}))).resolves.toBeUndefined();
  });
  it('allows raster-only image-set strings with density and MIME descriptors',async()=>{
    await expect(assertMermaidSourceLocal('flowchart TD\n A --> B',withConfig({themeCSS:`.node {background-image: image-set("${raster}" 1x type("image/png"), url('${raster}') 2x);}`}))).resolves.toBeUndefined();
  });
  it.each(['linear-gradient','radial-gradient','conic-gradient','repeating-linear-gradient','repeating-radial-gradient','repeating-conic-gradient'])('preserves inert image-set %s candidates',async name=>{
    await expect(assertMermaidSourceLocal('flowchart TD\n A --> B',withConfig({themeCSS:`.node {background-image:image-set(${name}(red,blue) 1x);}`}))).resolves.toBeUndefined();
  });
  it('rejects resources nested within an image-set gradient candidate',async()=>{
    await expect(assertMermaidSourceLocal('flowchart TD\n A --> B',withConfig({themeCSS:'.node {background-image:image-set(linear-gradient(red,url(https://example.invalid/p.png)) 1x);}'}))).rejects.toThrow(/automatic resource/i);
  });
  it('rejects unterminated CSS resource functions before a browser can recover them',async()=>{
    await expect(assertMermaidSourceLocal('flowchart TD\n A --> B',withConfig({themeCSS:'.node {background:url(https://example.invalid/image.png'}))).rejects.toThrow(/automatic resource/i);
  });
  it('rejects a missing parser instead of silently weakening admission',async()=>{
    await expect(assertMermaidSourceLocal('flowchart TD\n A --> B',{})).rejects.toThrow(/parser/i);
  });
  it('fails closed when the pinned flowchart database shape changes',async()=>{
    const api={...mermaid,mermaidAPI:{getDiagramFromText:async()=>({type:'flowchart-v2',db:{}})}};
    await expect(assertMermaidSourceLocal('flowchart TD\n A --> B',api)).rejects.toThrow(/database|compatib/i);
  });
  it.each(['nodes','classes'])('inspects decoded %s styles from the parsed database',async target=>{
    const nodes=target==='nodes'?[{cssStyles:['background-image:url(https://example.invalid/p.png)']}]:[];
    const classes=target==='classes'?new Map([['remote',{textStyles:['fill:url(https://example.invalid/p.svg)']}]]):new Map();
    const db={getVertices:()=>new Map(),getEdges:()=>[],getClasses:()=>classes,getData:()=>({nodes,edges:[]})};
    const api={...mermaid,mermaidAPI:{getDiagramFromText:async()=>({type:'flowchart-v2',db})}};
    await expect(assertMermaidSourceLocal('flowchart TD\n A --> B',api)).rejects.toThrow(/automatic resource/i);
  });
  it('preserves the existing size ceiling before either parser runs',async()=>{
    const api={parse:vi.fn(),mermaidAPI:{getDiagramFromText:vi.fn()}};
    await expect(assertMermaidSourceLocal('x'.repeat(MERMAID_MAX_TEXT_SIZE+1),api)).rejects.toThrow(/maximum.*size/i);
    expect(api.parse).not.toHaveBeenCalled();expect(api.mermaidAPI.getDiagramFromText).not.toHaveBeenCalled();
  });
  it('serializes initialize, both parses and render as one operation',async()=>{
    let release;
    const db={getVertices:()=>new Map(),getEdges:()=>[],getClasses:()=>new Map(),getData:()=>({nodes:[],edges:[]})};
    const api={initialize:vi.fn(),parse:vi.fn(async()=>({diagramType:'flowchart-v2',config:{}})),mermaidAPI:{getDiagramFromText:vi.fn(async()=>({type:'flowchart-v2',db}))},render:vi.fn().mockImplementationOnce(()=>new Promise(resolve=>{release=resolve;})).mockResolvedValue({svg:'second'})};
    const first=renderMermaidLocally(api,{},'flowchart TD\n A --> B','first');
    await vi.waitFor(()=>expect(release).toBeTypeOf('function'));
    const second=renderMermaidLocally(api,{},'flowchart TD\n C --> D','second');
    await Promise.resolve();expect(api.initialize).toHaveBeenCalledTimes(1);
    release({svg:'first'});await expect(first).resolves.toEqual({svg:'first'});await expect(second).resolves.toEqual({svg:'second'});
    expect(api.initialize).toHaveBeenCalledTimes(2);
  });
});
