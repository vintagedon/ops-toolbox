import { StrictMode } from 'react';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import mermaid from 'mermaid';
import elkLayouts from '@mermaid-js/layout-elk';
import MermaidRenderer from '../../src/tools/mermaid-renderer/MermaidRenderer.jsx';
import { getMermaidConfig } from '../../src/tools/mermaid-renderer/config.js';
import * as renderPolicy from '../../src/lib/mermaidSourcePolicy';

// Mock mermaid module
vi.mock('mermaid', () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn().mockResolvedValue({ svg: '<svg></svg>' }),
    parse: vi.fn().mockResolvedValue({diagramType:'flowchart-v2',config:{}}),
    mermaidAPI: {getDiagramFromText:vi.fn(async source=>{
      const nodes=source.includes('https://example.invalid/p.png')?[{img:'https://example.invalid/p.png'}]:[];
      return {type:'flowchart-v2',db:{getVertices:()=>new Map(nodes.map((node,index)=>[index,node])),getEdges:()=>[],getClasses:()=>new Map(),getData:()=>({nodes,edges:[]})}};
    })},
    registerLayoutLoaders: vi.fn(),
  },
}));
vi.mock('../../src/tools/mermaid-renderer/Editor.jsx',()=>({default:({value,onChange})=><textarea aria-label="Diagram source" value={value} onChange={event=>onChange(event.target.value)}/>}));

// Mock localStorage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(global, 'localStorage', {
  value: mockLocalStorage,
  writable: true,
});

describe('config.js', () => {
  it('getMermaidConfig(\'dark\', \'elk\') returns object with theme \'dark\' and layout \'elk\'', () => {
    const config = getMermaidConfig('dark', 'elk');
    expect(config).toEqual({
      startOnLoad: false,
      theme: 'dark',
      securityLevel: 'strict',
      flowchart: {
        useMaxWidth: true,
        htmlLabels: true,
        curve: 'linear',
      },
      layout: 'elk',
      elk: {
        mergeEdges: true,
        nodePlacementStrategy: 'SIMPLE',
        cycleBreakingStrategy: 'GREEDY',
      },
    });
  });

  it('getMermaidConfig(\'light\', \'dagre\') returns object with theme \'default\' and layout \'dagre\'', () => {
    const config = getMermaidConfig('light', 'dagre');
    expect(config).toEqual({
      startOnLoad: false,
      theme: 'default',
      securityLevel: 'strict',
      flowchart: {
        useMaxWidth: true,
        htmlLabels: true,
        curve: 'basis',
      },
      layout: 'dagre',
    });
  });

  it('ELK config includes mergeEdges property when layout is \'elk\'', () => {
    const config = getMermaidConfig('dark', 'elk');
    expect(config.elk).toHaveProperty('mergeEdges');
    expect(config.elk.mergeEdges).toBe(true);
  });

  it('Dagre config does not include elk property', () => {
    const config = getMermaidConfig('dark', 'dagre');
    expect(config).not.toHaveProperty('elk');
  });
});

describe('MermaidRenderer component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLocalStorage.getItem.mockImplementation(key=>key==='mermaid-layout'?'dagre':null);
    mermaid.parse.mockResolvedValue({diagramType:'flowchart-v2',config:{}});
    mermaid.render.mockResolvedValue({svg:'<svg data-testid="diagram-output"></svg>'});
  });

  it('renders without crashing (may need to mock mermaid.render and mermaid.registerLayoutLoaders)', () => {
    render(<MermaidRenderer />);
    expect(screen.getByText('Mermaid Renderer')).toBeInTheDocument();
  });

  it('contains expected control buttons (theme toggle, layout toggle, copy/download)', () => {
    render(<MermaidRenderer />);
    
    expect(screen.getByTitle('Toggle Theme')).toBeInTheDocument();
    expect(screen.getByTitle('Toggle Layout Engine')).toBeInTheDocument();
    expect(screen.getByTitle('Copy SVG')).toBeInTheDocument();
    expect(screen.getByTitle('Download SVG')).toBeInTheDocument();
    expect(screen.getByTitle('Download PNG')).toBeInTheDocument();
  });

  it('keeps the preview and downloads available when clipboard access fails', async () => {
    const writeText = vi.fn().mockRejectedValueOnce(new Error('Permission denied')).mockResolvedValueOnce(undefined);
    vi.stubGlobal('navigator', Object.create(navigator, { clipboard: { value: { writeText } } }));
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(<MermaidRenderer />);
      const diagram = await screen.findByTestId('diagram-output');
      const copy = screen.getByTitle('Copy SVG');
      fireEvent.click(copy);
      const notice = await screen.findByRole('alert');
      expect(screen.getByTestId('diagram-output')).toBe(diagram);
      expect(copy).toBeEnabled();
      expect(screen.getByTitle('Download SVG')).toBeEnabled();
      expect(screen.getByTitle('Download PNG')).toBeEnabled();
      expect(notice).toHaveTextContent(/could not copy svg/i);
      fireEvent.click(copy);
      await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
      expect(writeText).toHaveBeenCalledTimes(2);
      expect(mermaid.render).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
      errors.mockRestore();
    }
  });

  it('rejects resources before render and clears a previously exportable diagram',async()=>{
    const errors=vi.spyOn(console,'error').mockImplementation(()=>{});
    render(<MermaidRenderer/>);
    await screen.findByTestId('diagram-output');
    mermaid.render.mockClear();
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}),{target:{value:'flowchart TD\n A@{img: "https://example.invalid/p.png"}'}});
    expect(await screen.findByRole('alert')).toHaveTextContent(/automatic resource request/i);
    expect(mermaid.render).not.toHaveBeenCalled();
    expect(screen.queryByTestId('diagram-output')).not.toBeInTheDocument();
    expect(screen.getByTitle('Download SVG')).toBeDisabled();
    expect(screen.getByTitle('Download PNG')).toBeDisabled();
    expect(screen.getByTitle('Copy SVG')).toBeDisabled();
    errors.mockRestore();
  });

  it('does not render a stale parse result after newer source is rejected',async()=>{
    const errors=vi.spyOn(console,'error').mockImplementation(()=>{});
    render(<MermaidRenderer/>);
    await screen.findByTestId('diagram-output');
    let settle;
    mermaid.parse.mockImplementationOnce(()=>new Promise(resolve=>{settle=resolve;}));
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}),{target:{value:'flowchart TD\n A --> B'}});
    await waitFor(()=>expect(settle).toBeTypeOf('function'));
    mermaid.render.mockClear();
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}),{target:{value:'flowchart TD\n A@{img: "https://example.invalid/p.png"}'}});
    await new Promise(resolve=>setTimeout(resolve,350));
    settle({diagramType:'flowchart-v2',config:{}});
    await screen.findByText(/automatic resource request/i);
    await new Promise(resolve=>setTimeout(resolve,20));
    expect(mermaid.render).not.toHaveBeenCalled();
    expect(screen.queryByTestId('diagram-output')).not.toBeInTheDocument();
    errors.mockRestore();
  });

  it('does not restore an older SVG after newer source is rejected',async()=>{
    const errors=vi.spyOn(console,'error').mockImplementation(()=>{});
    render(<MermaidRenderer/>);
    await screen.findByTestId('diagram-output');
    let settle;
    mermaid.render.mockImplementationOnce(()=>new Promise(resolve=>{settle=resolve;}));
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}),{target:{value:'flowchart TD\n A --> B'}});
    await waitFor(()=>expect(settle).toBeTypeOf('function'));
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}),{target:{value:'flowchart TD\n A@{img: "https://example.invalid/p.png"}'}});
    await new Promise(resolve=>setTimeout(resolve,350));
    settle({svg:'<svg data-testid="stale-output"></svg>'});
    await screen.findByText(/automatic resource request/i);
    await new Promise(resolve=>setTimeout(resolve,20));
    expect(screen.queryByTestId('stale-output')).not.toBeInTheDocument();
    expect(screen.getByTitle('Download SVG')).toBeDisabled();
    errors.mockRestore();
  });
});


function finishOlderRequest(request, outcome) {
  if (outcome === 'success') request.resolve({svg: '<svg data-testid="stale-output"></svg>'});
  else request.reject(new Error('stale render failure'));
}

function expectExports(enabled) {
  for (const title of ['Download SVG', 'Download PNG', 'Copy SVG']) {
    const button = screen.getByTitle(title);
    if (enabled) expect(button).toBeEnabled();
    else expect(button).toBeDisabled();
  }
}

describe('MermaidRenderer unmount safeguards', () => {
  it.each(['success', 'rejection'])('ignores late %s after unmount', async outcome => {
    await vi.dynamicImportSettled();
    vi.clearAllMocks();
    mockLocalStorage.getItem.mockImplementation(key => key === 'mermaid-layout' ? 'dagre' : null);
    mermaid.parse.mockResolvedValue({diagramType: 'flowchart-v2', config: {}});
    const pending = Promise.withResolvers();
    mermaid.render.mockReturnValueOnce(pending.promise);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const unhandled = [];
    const recordRejection = reason => unhandled.push(reason);
    process.on('unhandledRejection', recordRejection);
    let write;
    try {
      const { unmount, container } = render(<MermaidRenderer />);
      await act(async () => { await vi.dynamicImportSettled(); });
      expect(mermaid.render).toHaveBeenCalledTimes(1);
      expect(mermaid.render).toHaveReturnedWith(pending.promise);
      const output = container.querySelector('.workbench-diagram-output');
      expect(output).toBeInTheDocument();
      unmount();
      expect(output).not.toBeInTheDocument();
      // A stale error handler could clear an already empty detached preview.
      write = vi.spyOn(output, 'innerHTML', 'set');
      await act(async () => {
        finishOlderRequest(pending, outcome);
        // Give Node a turn to report any unhandled rejection from the component.
        await nextTurn();
      });
      expect(unhandled).toEqual([]);
      expect(write).not.toHaveBeenCalled();
      expect(output).toBeEmptyDOMElement();
      expect(errors).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', recordRejection);
      write?.mockRestore();
      errors.mockRestore();
      pending.resolve(null);
    }
  });
});

describe('Mermaid render scheduling', () => {
  beforeEach(async () => {
    // A dynamic import can settle after fake timers: finish prior mounts before
    // resetting spies, including StrictMode's second registration callback.
    await vi.dynamicImportSettled();
    vi.useFakeTimers();
    vi.clearAllMocks();
    mockLocalStorage.getItem.mockImplementation(key => key === 'mermaid-layout' ? 'dagre' : null);
    mermaid.parse.mockResolvedValue({diagramType:'flowchart-v2', config:{}});
    mermaid.render.mockResolvedValue({svg:'<svg data-testid="diagram-output"></svg>'});
  });
  afterEach(async () => {
    await act(async () => { await vi.dynamicImportSettled(); });
    vi.useRealTimers();
  });
  const advance = milliseconds => act(async () => {
    await vi.dynamicImportSettled();
    await vi.advanceTimersByTimeAsync(milliseconds);
    await vi.dynamicImportSettled();
  });

  it('renders once initially and once per theme or layout change without a delayed duplicate', async () => {
    render(<MermaidRenderer />);
    await advance(600);
    expect(mermaid.render).toHaveBeenCalledTimes(1);
    for (const title of ['Toggle Theme', 'Toggle Layout Engine']) {
      mermaid.render.mockClear();
      fireEvent.click(screen.getByTitle(title));
      await advance(0);
      expect(mermaid.render).toHaveBeenCalledTimes(1);
      await advance(600);
      expect(mermaid.render).toHaveBeenCalledTimes(1);
    }
  });

  it('renders after the development StrictMode effect restart', async () => {
    render(<StrictMode><MermaidRenderer /></StrictMode>);
    await advance(600);
    expect(mermaid.render).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('diagram-output')).toBeInTheDocument();
    expect(screen.getByTitle('Download SVG')).toBeEnabled();
  });

  it('waits for ELK registration before the first ELK render and renders it once', async () => {
    mockLocalStorage.getItem.mockImplementation(key => key === 'mermaid-layout' ? 'elk' : null);
    render(<MermaidRenderer />);
    expect(mermaid.render).not.toHaveBeenCalled();
    await advance(600);
    expect(mermaid.registerLayoutLoaders).toHaveBeenCalledTimes(1);
    expect(Array.isArray(elkLayouts)).toBe(true);
    expect(elkLayouts.some(loader => loader.name === 'elk' && typeof loader.loader === 'function')).toBe(true);
    expect(mermaid.registerLayoutLoaders).toHaveBeenCalledWith(elkLayouts);
    expect(mermaid.render).toHaveBeenCalledTimes(1);
    expect(mermaid.initialize.mock.calls[0][0].layout).toBe('elk');
  });

  it('debounces source changes and renders only the latest source', async () => {
    render(<MermaidRenderer />);
    await advance(600);
    mermaid.render.mockClear();
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}), {target:{value:'flowchart TD\n A --> B'}});
    await advance(200);
    expect(mermaid.render).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}), {target:{value:'flowchart TD\n A --> C'}});
    await advance(299);
    expect(mermaid.render).not.toHaveBeenCalled();
    await advance(1);
    expect(mermaid.render).toHaveBeenCalledTimes(1);
    expect(mermaid.render.mock.calls[0][1]).toBe('flowchart TD\n A --> C');
  });

  it('renders current edited source on theme change without repeating when the source debounce expires', async () => {
    render(<MermaidRenderer />);
    await advance(600);
    mermaid.render.mockClear();
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}), {target:{value:'flowchart TD\n A --> C'}});
    await advance(100);
    fireEvent.click(screen.getByTitle('Toggle Theme'));
    await advance(0);
    expect(mermaid.render).toHaveBeenCalledTimes(1);
    expect(mermaid.render.mock.calls[0][1]).toBe('flowchart TD\n A --> C');
    await advance(600);
    expect(mermaid.render).toHaveBeenCalledTimes(1);
  });

  it('retains a completed diagram when a source edit is undone before the debounce settles', async () => {
    render(<MermaidRenderer />);
    await advance(600);
    const editor = screen.getByRole('textbox', {name:'Diagram source'});
    const source = editor.value;
    const diagram = screen.getByTestId('diagram-output');
    mermaid.render.mockClear();
    fireEvent.change(editor, {target:{value:'flowchart TD\n A --> C'}});
    await advance(100);
    fireEvent.change(editor, {target:{value:source}});
    expect(screen.getByTestId('diagram-output')).toBe(diagram);
    expect(screen.getByTitle('Download SVG')).toBeEnabled();
    await advance(600);
    expect(mermaid.render).not.toHaveBeenCalled();
    expect(screen.getByTestId('diagram-output')).toBe(diagram);
  });

  it('retries a failed source once after an edit is undone, without looping on failure', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(<MermaidRenderer />);
      await advance(600);
      mermaid.render.mockRejectedValue(new Error('Temporary render failure'));
      mermaid.render.mockClear();
      const source = 'flowchart TD\n A --> B';
      fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}), {target:{value:source}});
      await advance(600);
      expect(mermaid.render).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('alert')).toHaveTextContent('Temporary render failure');
      fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}), {target:{value:'flowchart TD\n A --> C'}});
      await advance(100);
      fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}), {target:{value:source}});
      await advance(1200);
      expect(mermaid.render).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('alert')).toHaveTextContent('Temporary render failure');
      expect(screen.getByTitle('Download SVG')).toBeDisabled();
    } finally {
      errors.mockRestore();
    }
  });

  it('retries a canceled request when source returns to its previous text', async () => {
    render(<MermaidRenderer />);
    await advance(600);
    let finishParse;
    mermaid.parse.mockImplementationOnce(() => new Promise(resolve => { finishParse = resolve; }));
    const source = 'flowchart TD\n A --> B';
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}), {target:{value:source}});
    await advance(300);
    expect(finishParse).toBeTypeOf('function');
    mermaid.render.mockClear();
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}), {target:{value:'flowchart TD\n A --> C'}});
    await act(async () => { finishParse({diagramType:'flowchart-v2', config:{}}); });
    expect(mermaid.render).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}), {target:{value:source}});
    await advance(600);
    expect(mermaid.render).toHaveBeenCalledTimes(1);
    expect(mermaid.render.mock.calls[0][1]).toBe(source);
    expect(screen.getByTitle('Download SVG')).toBeEnabled();
  });

  it('keeps manual mode explicit and resumes live updates when enabled', async () => {
    render(<MermaidRenderer />);
    await advance(600);
    fireEvent.click(screen.getByRole('switch'));
    mermaid.render.mockClear();
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}), {target:{value:'flowchart TD\n A --> B'}});
    await advance(600);
    expect(mermaid.render).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTitle('Render Diagram'));
    await advance(0);
    expect(mermaid.render).toHaveBeenCalledTimes(1);
    fireEvent.change(screen.getByRole('textbox', {name:'Diagram source'}), {target:{value:'flowchart TD\n A --> C'}});
    await advance(600);
    fireEvent.click(screen.getByRole('switch'));
    await advance(600);
    expect(mermaid.render).toHaveBeenCalledTimes(2);
    expect(mermaid.render.mock.calls[1][1]).toBe('flowchart TD\n A --> C');
  });

  it.each(['success', 'rejection'])('ignores superseded %s while the edited diagram is queued', async outcome => {
    const older = Promise.withResolvers();
    const newer = Promise.withResolvers();
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    mermaid.render.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
    try {
      const { container } = render(<MermaidRenderer />);
      await advance(600);
      expect(mermaid.render).toHaveBeenCalledTimes(1);
      const editor = screen.getByRole('textbox', {name: 'Diagram source'});
      const edited = 'flowchart TD\n A --> C';
      fireEvent.change(editor, {target: {value: edited}});
      await advance(300);
      // The real policy serializes renders. Only the first has reached Mermaid.
      expect(mermaid.render).toHaveBeenCalledTimes(1);
      await act(async () => { finishOlderRequest(older, outcome); });
      await advance(0);
      expect(mermaid.render).toHaveBeenCalledTimes(2);
      expect(mermaid.render.mock.calls[1][1]).toBe(edited);
      expect(container.querySelector('.workbench-diagram-output')).toBeEmptyDOMElement();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expectExports(false);

      await act(async () => { newer.resolve({svg: '<svg data-testid="current-output"></svg>'}); });
      await advance(0);
      expect(screen.getByTestId('current-output')).toBeInTheDocument();
      expect(screen.queryByTestId('stale-output')).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expectExports(true);
      expect(errors).not.toHaveBeenCalled();
      expect(mermaid.initialize).toHaveBeenLastCalledWith(expect.objectContaining({
        securityLevel: 'strict', startOnLoad: false,
      }));
    } finally {
      older.resolve(null);
      newer.resolve(null);
      errors.mockRestore();
    }
  });

  it.each(['success', 'rejection'])('keeps the newer theme preview after an older %s arrives last', async outcome => {
    render(<MermaidRenderer />);
    await advance(600);
    expect(screen.getByTestId('diagram-output')).toBeInTheDocument();
    const older = Promise.withResolvers();
    const newer = Promise.withResolvers();
    // Control completion above the queue for this pair only. Both requests
    // have identical source, so a source comparison alone cannot protect B.
    const request = vi.spyOn(renderPolicy, 'renderMermaidLocally')
      .mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      fireEvent.click(screen.getByTitle('Toggle Theme'));
      await advance(0);
      expect(request).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByTitle('Toggle Theme'));
      await advance(0);
      expect(request).toHaveBeenCalledTimes(2);
      expect(request.mock.calls[0][2]).toBe(request.mock.calls[1][2]);
      expect(request.mock.calls[0][1].theme).not.toBe(request.mock.calls[1][1].theme);
      expectExports(false);
      await act(async () => { newer.resolve({svg: '<svg data-testid="new-theme"></svg>'}); });
      await advance(0);
      const current = screen.getByTestId('new-theme');
      expectExports(true);

      await act(async () => { finishOlderRequest(older, outcome); });
      await advance(0);
      expect(screen.getByTestId('new-theme')).toBe(current);
      expect(screen.queryByTestId('stale-output')).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expectExports(true);
      expect(errors).not.toHaveBeenCalled();
    } finally {
      request.mockRestore();
      errors.mockRestore();
      older.resolve(null);
      newer.resolve(null);
    }
  });

  it('reports a current render failure and disables exports of the previous preview', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(<MermaidRenderer />);
      await advance(600);
      expect(screen.getByTestId('diagram-output')).toBeInTheDocument();
      expectExports(true);
      const failure = new Error('intended current diagnostic');
      mermaid.render.mockRejectedValueOnce(failure);
      fireEvent.change(screen.getByRole('textbox', {name: 'Diagram source'}), {
        target: {value: 'flowchart TD\n A --> C'},
      });
      await advance(600);
      expect(screen.getByRole('alert')).toHaveTextContent(failure.message);
      expect(screen.queryByTestId('diagram-output')).not.toBeInTheDocument();
      expectExports(false);
      expect(errors).toHaveBeenCalledTimes(1);
      expect(errors).toHaveBeenCalledWith('Mermaid render error:', failure);
    } finally {
      errors.mockRestore();
    }
  });
});
