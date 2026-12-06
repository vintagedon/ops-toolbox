/** @file DirectoryGrid.jsx — Registry-derived grouped tool index and composed filters. @license MIT */
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { toolRegistry } from '../lib/toolRegistry';
import { filterTools, getCategoryRoutes, isLocalOnly } from '../lib/toolFilters';
import ToolSearch from './ToolSearch';
import StatusBadge from './StatusBadge';

export default function DirectoryGrid({ category = '', entries = toolRegistry }) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setCategory] = useState('');
  const [localOnly, setLocalOnly] = useState(false);
  const location = useLocation();
  const routes = getCategoryRoutes(entries);
  const visible = filterTools(entries, {query,category:category || selectedCategory,localOnly});
  const groups = routes.map(route => ({...route, tools:visible.filter(tool=>tool.category===route.category)})).filter(group=>group.tools.length);
  const reset = () => {setQuery('');setCategory('');setLocalOnly(false);};
  return <section aria-labelledby="directory-title" className="w-full min-w-0">
    <div className="mb-6 border-b border-border pb-5">
      <p className="micro-label text-text-muted mb-2">Operations workspace</p>
      <h1 id="directory-title" className="text-2xl sm:text-3xl font-semibold text-text-primary">{category ? `${category} tools` : 'Tools for the work in front of you.'}</h1>
      <p className="text-text-secondary mt-2 max-w-[70ch]">Find a tool, work with your data, and get back to the task.</p>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-mono text-text-muted mt-4"><span>{entries.length} tools</span><span>{entries.filter(isLocalOnly).length} local-only</span><span>{routes.length} categories</span></p>
    </div>
    <ToolSearch query={query} onQueryChange={setQuery} firstPath={visible[0] ? `/${visible[0].path}` : null} autoFocus={Boolean(location.state?.focusSearch)}/>
    <div className="flex flex-wrap items-center gap-4 py-4 text-sm">
      {!category && <label className="flex items-center gap-2">Category
        <select aria-label="Category" value={selectedCategory} onChange={e=>setCategory(e.target.value)} className="bg-surface-1 border border-border rounded px-2 py-1 text-text-primary">
          <option value="">All categories</option>{routes.map(route=><option key={route.slug} value={route.category}>{route.category}</option>)}
        </select>
      </label>}
      <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={localOnly} onChange={e=>setLocalOnly(e.target.checked)} className="accent-accent w-4 h-4"/>Local-only</label>
      <span className="text-text-muted" role="status">{visible.length} result{visible.length===1?'':'s'}</span>
      {(query || selectedCategory || localOnly) && <button type="button" onClick={reset} className="text-accent underline underline-offset-4">Reset filters</button>}
    </div>
    {localOnly && <p className="text-sm text-text-secondary mb-4 max-w-[70ch]">Shows tools that process locally and work disconnected. This filter changes the list; it does not block network access.</p>}
    {!visible.length ? <div className="border border-border rounded-md p-6 bg-surface-1"><h2 className="text-lg font-semibold text-text-primary">No tools match these filters.</h2><p className="mt-2 text-text-secondary">Try a different search or reset the filters above.</p></div> :
      <table className="tool-index w-full table-fixed text-left text-sm border-collapse" aria-label={category ? `${category} tool index` : 'Tool index'}>
        <colgroup><col className="w-9 sm:w-12"/><col className="w-2/5 sm:w-[30%]"/><col className="hidden lg:table-column lg:w-[15%]"/><col/></colgroup>
        <thead className="text-text-muted text-xs"><tr><th scope="col" className="py-2 font-normal">No.</th><th scope="col" className="font-normal">Tool</th><th scope="col" className="hidden lg:table-cell font-normal">Category</th><th scope="col" className="font-normal">Purpose</th></tr></thead>
        {groups.map(group=><tbody key={group.slug}>
          <tr className="tool-group"><th colSpan={4} scope="rowgroup" className="bg-surface-2 border-y border-border py-3 px-2"><Link to={group.path} className="text-accent hover:underline">{group.category} tools <span className="font-normal text-text-muted">({group.tools.length})</span><span aria-hidden="true" className="ml-2">↗</span></Link></th></tr>
          {group.tools.map(tool=><tr key={tool.id} className="tool-row relative border-b border-border-subtle hover:bg-surface-1 focus-within:bg-surface-1">
            <td className="font-mono text-xs text-text-muted py-4 align-top">{String(entries.indexOf(tool)+1).padStart(2,'0')}</td>
            <th scope="row" className="py-4 pr-3 align-top font-medium"><Link to={`/${tool.path}`} className="tool-row-link text-text-primary hover:text-accent after:absolute after:inset-0"><span>{tool.name}</span>{tool.status!=='stable' && <span className="block mt-1"><StatusBadge status={tool.status==='beta'?'info':'warning'} label={tool.status==='beta'?'Beta':'Experimental'}/></span>}</Link></th>
            <td className="hidden lg:table-cell py-4 pr-3 text-text-secondary align-top">{tool.category}</td>
            <td className="py-4 text-text-secondary align-top">{tool.description}{!isLocalOnly(tool)&&<span className="block font-medium text-text-primary mt-1">{tool.processingMode==='local'?'Requires a connection':tool.processingMode==='hybrid'?'Hybrid processing':'Remote processing'}</span>}</td>
          </tr>)}
        </tbody>)}
      </table>}
  </section>;
}
