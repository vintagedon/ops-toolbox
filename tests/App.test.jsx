/** @file Real application route and workspace keyboard integration. */
import { it,expect,vi,beforeEach,afterEach } from 'vitest';
import { render,screen,fireEvent,waitFor,within } from '@testing-library/react';
import App from '../src/App';
beforeEach(()=>{localStorage.clear();window.history.replaceState({},'','/');vi.stubGlobal('matchMedia',vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()})));});
afterEach(()=>vi.unstubAllGlobals());
it('opens a category from the index and scopes discovery',async()=>{render(<App/>);fireEvent.click(screen.getByRole('link',{name:/Networking tools/}));expect(await screen.findByRole('heading',{name:'Networking tools'})).toBeInTheDocument();expect(window.location.pathname).toBe('/category/networking');expect(within(screen.getByRole('table')).queryByText('Password Generator')).not.toBeInTheDocument();});
it('provides a skip link and slash access to discovery from a tool route',async()=>{window.history.replaceState({},'','/base64');render(<App/>);expect(await screen.findByRole('heading',{name:'Base64 Codec'})).toBeInTheDocument();const skip=screen.getByRole('link',{name:'Skip to workspace'});expect(skip).toHaveAttribute('href','#workspace-main');screen.getByRole('main').focus();fireEvent.keyDown(document,{key:'/'});await waitFor(()=>expect(screen.getByRole('searchbox')).toHaveFocus());expect(window.location.pathname).toBe('/');});
it('renders unknown category and arbitrary routes as NotFound',async()=>{window.history.replaceState({},'','/category/nonexistent');render(<App/>);expect(await screen.findByText('Tool Not Found')).toBeInTheDocument();expect(screen.getByRole('link',{name:/Back to Tool Directory/})).toHaveAttribute('href','/');});
