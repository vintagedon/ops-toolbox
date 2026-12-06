/** @file ToolLayout.jsx — Responsive workspace shell, skip link and persistent discovery. @license MIT */
import { useEffect, useRef } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { edition } from 'virtual:edition';
import { useTheme } from '../hooks/useTheme';
import { useDensity } from '../hooks/useDensity';
import { useFontFamily } from '../hooks/useFontFamily';
import SettingsFlyout from './SettingsFlyout';
import WorkspaceNav from './WorkspaceNav';
import { ChevronRight } from 'lucide-react';
import { toolRegistry } from '../lib/toolRegistry';
import { getCategoryRoutes } from '../lib/toolFilters';
export default function ToolLayout(){
  const theme=useTheme(), density=useDensity(), fontFamily=useFontFamily();
  const location=useLocation();
  const tool = toolRegistry.find(item => location.pathname === `/${item.path}`);
  const category = tool && getCategoryRoutes(toolRegistry).find(route => route.category === tool.category);
  const previousPath=useRef(location.pathname);
  useEffect(()=>{
    if(previousPath.current!==location.pathname){
      previousPath.current=location.pathname;
      if(!location.state?.focusSearch)document.getElementById('workspace-main')?.focus();
    }
  },[location.pathname,location.state]);
  return <div className="min-h-screen flex flex-col workspace-shell text-text-primary font-sans">
    <a href="#workspace-main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-accent focus:text-on-fill focus:p-3">Skip to workspace</a>
    <header className="workspace-header sticky top-0 z-50">
      <div className="workspace-header-inner">
        <Link to="/" className="workspace-brand"><img src="/logo.svg" alt="" width="28" height="28" aria-hidden="true"/><span>Ops Toolbox</span></Link>
        <div className="workspace-header-actions"><Link to="/about">About</Link><SettingsFlyout theme={theme} density={density} fontFamily={fontFamily}/></div>
      </div>
    </header>
    <div data-workspace className="workspace-body flex-1">
      <WorkspaceNav/>
      <main data-route={location.pathname} id="workspace-main" tabIndex={-1} className="workspace-content focus:outline-none [&>div]:max-w-none">
        {category && <nav className="workspace-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Tool library</Link><ChevronRight size={13} aria-hidden="true"/>
          <Link to={category.path}>{category.category}</Link><ChevronRight size={13} aria-hidden="true"/>
          <span aria-current="page">{tool.name}</span>
        </nav>}
        <Outlet/>
      </main>
    </div>
    <footer className="workspace-footer">
      <span>{edition === 'airgap' ? 'Airgap edition · Local, disconnected tools.' : 'Full edition · Local tools and explicitly requested connected lookups.'}</span><Link to="/about" className="underline underline-offset-2">Privacy &amp; about</Link><a href="https://github.com/vintagedon/ops-toolbox" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Source on GitHub</a>
    </footer>
  </div>;
}
