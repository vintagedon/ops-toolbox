/** @file ToolWorkbench.jsx — Shared tool heading and input/result panels. @license MIT */
import { useId } from 'react';
import { PanelRight, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { toolRegistry } from '../lib/toolRegistry';
import { isLocalOnly } from '../lib/toolFilters';

export function ToolWorkbench({ toolId, title, description, children }) {
  const tool = toolRegistry.find(entry => entry.id === toolId);
  const local = tool && isLocalOnly(tool);
  return (
    <div className="workbench-tool">
      <header className="workbench-header">
        <div>
          {tool && <p className="workspace-kicker">{tool.category.toUpperCase()}</p>}
          <h1>{title}</h1>
          {(description || tool?.description) && <p>{description || tool.description}</p>}
        </div>
        {tool && <span className="workbench-metadata">
          {local && <ShieldCheck size={16} aria-hidden="true"/>}
          {local ? 'Runs locally' : 'Requires a connection'}
        </span>}
      </header>
      <div className="workbench-content">{children}</div>
    </div>
  );
}

export function ToolPanel({ title, kind = 'input', children, flush = false }) {
  const id = useId();
  const Icon = kind === 'result' ? PanelRight : SlidersHorizontal;
  return (
    <section className="workbench-panel" aria-labelledby={id}>
      <header><h2 id={id}>{title}</h2><Icon size={17} aria-hidden="true"/></header>
      <div className={flush ? 'workbench-panel-flush' : 'workbench-panel-body space-y-4'}>{children}</div>
    </section>
  );
}

export function ToolResultPlaceholder({ children }) {
  return <p className="workbench-placeholder text-text-secondary">{children}</p>;
}
