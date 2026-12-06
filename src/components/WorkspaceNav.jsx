/** @file WorkspaceNav.jsx — Searchable, collapsible tool navigation. @license MIT */
import { useEffect, useRef, useState } from 'react';
import { ChevronRight, LayoutGrid, Search, Menu, X, Info } from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { toolRegistry } from '../lib/toolRegistry';
import { filterTools, getCategoryRoutes } from '../lib/toolFilters';
import { shouldIgnoreSearchShortcut } from './ToolSearch';

const routes = getCategoryRoutes(toolRegistry);

export default function WorkspaceNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState({});
  const toggle = useRef(null);
  const search = useRef(null);
  const filtering = Boolean(query.trim());
  const matches = filterTools(toolRegistry, { query });
  const current = toolRegistry.find(tool => pathname === '/' + tool.path);
  const activeCategory = current?.category ?? routes.find(route => route.path === pathname)?.category;

  useEffect(() => {
    const shortcut = event => {
      if (shouldIgnoreSearchShortcut(event) || document.querySelector('[data-tool-search]')) return;
      event.preventDefault();
      if (search.current?.getClientRects().length) search.current.focus();
      else {
        setOpen(true);
        requestAnimationFrame(() => search.current?.focus());
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);

  const choose = () => {
    setQuery('');
    // When changing category, reveal the destination's tool automatically.
    setExpanded({});
    if (open) setOpen(false);
    requestAnimationFrame(() => document.getElementById('workspace-main')?.focus());
  };

  return <aside className="workspace-rail" onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      toggle.current?.focus();
    }
  }}>
    <button ref={toggle} type="button" aria-label="Tool navigation" aria-controls="workspace-nav" aria-expanded={open}
      onClick={() => setOpen(value => !value)} className="rail-mobile-toggle">
      {open ? <X size={17} aria-hidden="true"/> : <Menu size={17} aria-hidden="true"/>}
      {open ? 'Close navigation' : 'Choose a tool'}
    </button>
    <nav id="workspace-nav" aria-label="Tool navigation" data-open={open} className="rail-nav">
      <div className="rail-search">
        <Search size={16} aria-hidden="true"/>
        <input type="search" aria-label="Find a tool" placeholder="Find a tool" ref={search} value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape' && query) { event.stopPropagation(); setQuery(''); }
            if (event.key === 'Enter' && matches[0]) {
              event.preventDefault();
              navigate('/' + matches[0].path);
              choose();
            }
          }}/>
      </div>
      <NavLink to="/" end onClick={choose} className="rail-library">
        <LayoutGrid size={16} aria-hidden="true"/> Tool library <span className="rail-count">{toolRegistry.length}</span>
      </NavLink>
      <p className="rail-label">Categories</p>
      {routes.map(({ category, slug }) => {
        const tools = matches.filter(tool => tool.category === category);
        const show = filtering || (expanded[slug] ?? activeCategory === category);
        if (!tools.length) return null;
        const listId = `rail-category-${slug}`;
        return <section key={slug} className="rail-group">
          {filtering ? <div className="rail-category">{category}<span className="rail-count">{tools.length}</span></div>
            : <button type="button" className="rail-category" aria-expanded={show} aria-controls={listId}
                onClick={() => setExpanded(previous => ({ ...previous, [slug]: !show }))}>
                <ChevronRight className={show ? 'rotate-90' : ''} size={14} aria-hidden="true"/>{category}
                <span className="rail-count">{tools.length}</span>
              </button>}
          <ul id={listId} className="rail-tools" hidden={!show}>
            {tools.map(tool => <li key={tool.id}><NavLink to={`/${tool.path}`} end onClick={choose}>{tool.name}</NavLink></li>)}
          </ul>
        </section>;
      })}
      {filtering && !matches.length && <p className="rail-empty" role="status">No tools found.</p>}
      <NavLink to="/about" onClick={choose} className="rail-about"><Info size={15} aria-hidden="true"/> About &amp; privacy</NavLink>
    </nav>
  </aside>;
}
