/** @file WorkspaceNav.jsx — Persistent desktop navigation and dismissible mobile panel. @license MIT */
import { useState, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { toolRegistry } from '../lib/toolRegistry';
import { getCategoryRoutes } from '../lib/toolFilters';
const linkClass=({isActive})=>`block rounded px-3 py-2 text-sm ${isActive?'bg-accent text-on-fill font-semibold':'text-text-primary hover:bg-surface-1'}`;
export default function WorkspaceNav(){
  const [open,setOpen]=useState(false);
  const toggle=useRef(null);
  const choose=()=>{if(open){setOpen(false);requestAnimationFrame(()=>document.getElementById('workspace-main')?.focus());}};
  return <aside className="min-w-0 md:w-56 lg:w-60 md:shrink-0">
    <button ref={toggle} type="button" aria-label="Tool navigation" aria-controls="workspace-nav" aria-expanded={open} onClick={()=>setOpen(value=>!value)} className="md:hidden w-full mb-3 px-3 py-2 text-left bg-surface-1 border border-border rounded text-text-primary">{open?'Close navigation':'Browse tools'} <span aria-hidden="true" className="float-right">{open?'−':'+'}</span></button>
    <nav id="workspace-nav" aria-label="Tool navigation" className={`${open?'block':'hidden'} md:block md:sticky md:top-20 md:max-h-[calc(100vh-6rem)] md:overflow-y-auto pb-4`} onKeyDown={e=>{if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();setOpen(false);toggle.current?.focus();}}}>
      <NavLink to="/" end onClick={choose} className={linkClass}>All tools</NavLink>
      {getCategoryRoutes(toolRegistry).map(({category,slug,path})=><section key={slug} className="mt-5">
        <NavLink to={path} end onClick={choose} className={({isActive})=>`${linkClass({isActive})} font-semibold`}>{category}</NavLink>
        <ul className="mt-1">{toolRegistry.filter(tool=>tool.category===category).map(tool=><li key={tool.id}><NavLink to={`/${tool.path}`} end onClick={choose} className={linkClass}>{tool.name}</NavLink></li>)}</ul>
      </section>)}
      <NavLink to="/about" onClick={choose} className={linkClass}>About Ops Toolbox</NavLink>
    </nav>
  </aside>;
}
