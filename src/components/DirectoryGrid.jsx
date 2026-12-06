/** @file DirectoryGrid.jsx — Registry-derived card library and composed filters. @license MIT */
import { useState } from 'react';
import {
  ArrowUpRight, Binary, Braces, CalendarClock, Clock, Database, FileLock, FileText, Fingerprint,
  GitCompare, Hash, KeyRound, Link2, ListFilter, ListTree, Lock, LockKeyhole, MonitorSmartphone,
  Network, Regex, ShieldCheck, Table, Terminal, Type, Workflow,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { toolRegistry } from '../lib/toolRegistry';
import { filterTools, getCategoryRoutes, isLocalOnly } from '../lib/toolFilters';
import ToolSearch from './ToolSearch';
import ToolLibraryHero from './ToolLibraryHero';
import StatusBadge from './StatusBadge';

const toolIcons = {
  Binary, Braces, CalendarClock, Clock, Database, FileLock, FileText, Fingerprint, GitCompare,
  Hash, KeyRound, Link: Link2, Link2, ListFilter, ListTree, Lock, LockKeyhole, MonitorSmartphone,
  Network, Regex, ShieldCheck, Table, Terminal, Type, Workflow,
};

export default function DirectoryGrid({ category = '', entries = toolRegistry }) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setCategory] = useState('');
  const [localOnly, setLocalOnly] = useState(false);
  const location = useLocation();
  const routes = getCategoryRoutes(entries);
  const visible = filterTools(entries, { query, category: category || selectedCategory, localOnly });
  const groups = routes.map(route => ({ ...route, tools: visible.filter(tool => tool.category === route.category) })).filter(group => group.tools.length);
  const reset = () => { setQuery(''); setCategory(''); setLocalOnly(false); };
  return <section className="tool-library" aria-labelledby="directory-title">
    {category ? <header className="library-category-head">
      <Link to="/" className="workspace-quiet-link">Tool library</Link>
      <h1 id="directory-title">{category} tools</h1>
    </header> : <ToolLibraryHero total={entries.length} localCount={entries.filter(isLocalOnly).length}
      categoryCount={routes.length} search={() => document.getElementById('tool-search')?.focus()}/>}
    <section className="library-index" aria-label={category ? `${category} tools` : 'Tool library'}>
      {!category && <div className="library-index-title">
        <h2>Tool library</h2><span className="text-text-muted text-sm">Browse by category or search by task.</span>
      </div>}
      <ToolSearch query={query} onQueryChange={setQuery} firstPath={visible[0] ? `/${visible[0].path}` : null}
        autoFocus={Boolean(location.state?.focusSearch)}/>
      <div className="library-filters">
        {!category && <label className="flex items-center gap-2">Category
          <select value={selectedCategory} onChange={event => setCategory(event.target.value)} className="workspace-field">
            <option value="">All categories</option>
            {routes.map(route => <option key={route.slug} value={route.category}>{route.category}</option>)}
          </select>
        </label>}
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={localOnly} onChange={event => setLocalOnly(event.target.checked)} className="accent-accent w-4 h-4"/>
          Local-only
        </label>
        {(query || selectedCategory || localOnly) && <button type="button" onClick={reset} className="workspace-quiet-link">Reset filters</button>}
        <span className="library-filter-count text-text-muted" role="status">{visible.length} result{visible.length === 1 ? '' : 's'}</span>
      </div>
      {localOnly && <p className="text-sm text-text-secondary mb-4">Shows tools that run locally and work offline. This filter does not block network access.</p>}
      {!visible.length ? <div className="library-empty"><h2>No tools match these filters.</h2><p>Try a different search or reset the filters above.</p></div>
        : groups.map(group => <section key={group.slug} className="library-group" aria-labelledby={`library-${group.slug}`}>
          <div className="library-group-head">
            <h2 id={`library-${group.slug}`}>{group.category} {!category && <span className="sr-only">tools</span>}</h2>
            <span className="library-group-count">{group.tools.length}</span>
            {!category && <Link to={group.path} aria-label={`Browse ${group.category} tools`} className="workspace-quiet-link">View category <ArrowUpRight size={14} aria-hidden="true"/></Link>}
          </div>
          <ul className="library-cards">
            {group.tools.map(tool => {
              const Icon = toolIcons[tool.icon] ?? Terminal;
              return <li key={tool.id}><Link to={`/${tool.path}`} className="library-card"
                aria-label={tool.name}>
                <span className="library-card-icon"><Icon size={19} aria-hidden="true"/></span>
                <ArrowUpRight size={16} className="library-card-arrow" aria-hidden="true"/>
                <h3>{tool.name}</h3>
                <p>{tool.description}</p>
                {tool.status !== 'stable' && <StatusBadge status={tool.status === 'beta' ? 'info' : 'warning'} label={tool.status === 'beta' ? 'Beta' : 'Experimental'}/>}
                {!isLocalOnly(tool) && <span className="library-capability">{tool.processingMode === 'local' ? 'Requires a connection' : tool.processingMode === 'hybrid' ? 'Hybrid processing' : 'Remote processing'}</span>}
              </Link></li>;
            })}
          </ul>
        </section>)}
    </section>
  </section>;
}
