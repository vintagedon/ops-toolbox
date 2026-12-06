/** @file ToolLayout.jsx — Responsive workspace shell, skip link and persistent discovery. @license MIT */
import { useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../hooks/useTheme';
import { useDensity } from '../hooks/useDensity';
import { useFontFamily } from '../hooks/useFontFamily';
import {edition} from 'virtual:edition';
import SettingsFlyout from './SettingsFlyout';
import WorkspaceNav from './WorkspaceNav';
import { shouldIgnoreSearchShortcut } from './ToolSearch';
export default function ToolLayout(){
  const theme=useTheme(), density=useDensity(), fontFamily=useFontFamily();
  const location=useLocation(), navigate=useNavigate();
  const previousPath=useRef(location.pathname);
  useEffect(()=>{
    if(previousPath.current!==location.pathname){
      previousPath.current=location.pathname;
      if(!location.state?.focusSearch)document.getElementById('workspace-main')?.focus();
    }
  },[location.pathname,location.state]);
  useEffect(()=>{
    const search=event=>{
      if(shouldIgnoreSearchShortcut(event))return;
      if(document.querySelector('[data-tool-search]'))return;
      event.preventDefault();navigate('/',{state:{focusSearch:true}});
    };
    document.addEventListener('keydown',search);
    return()=>document.removeEventListener('keydown',search);
  },[navigate]);
  return <div className="min-h-screen flex flex-col bg-canvas text-text-primary font-sans">
    <a href="#workspace-main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-accent focus:text-on-fill focus:p-3">Skip to workspace</a>
    <header className="sticky top-0 z-50 bg-canvas/95 backdrop-blur-md border-b border-border">
      <div className="w-[94%] md:w-[90%] mx-auto flex items-center justify-between h-14 gap-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-text-primary hover:underline"><img src="/logo.svg" alt="" width="22" height="22" aria-hidden="true"/><span>Ops Toolbox</span></Link>
        <SettingsFlyout theme={theme} density={density} fontFamily={fontFamily}/>
      </div>
    </header>
    <div data-workspace className="w-[94%] md:w-[90%] mx-auto flex-1 md:flex gap-6 py-5">
      <WorkspaceNav/>
      <main data-route={location.pathname} id="workspace-main" tabIndex={-1} className="min-w-0 flex-1 bg-bg border border-border rounded p-3 sm:p-6 focus:outline-none [&>div]:max-w-none"><Outlet/></main>
    </div>
    <footer className="w-[94%] md:w-[90%] mx-auto border-t border-border py-4 text-xs flex flex-wrap gap-x-4 gap-y-2 text-text-primary">
      <span>{edition === 'airgap' ? 'Airgap edition · Local, disconnected tools.' : 'Full edition · Local tools and explicitly requested connected lookups.'}</span><Link to="/about" className="underline underline-offset-2">Privacy &amp; about</Link><a href="https://github.com/vintagedon/ops-toolbox" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Source on GitHub</a>
    </footer>
  </div>;
}
