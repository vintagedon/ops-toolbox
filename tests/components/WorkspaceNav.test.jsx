/** @file Mobile navigation dismissal, focus return and route selection. */
import { it,expect } from 'vitest';
import { render,screen,fireEvent,waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WorkspaceNav from '../../src/components/WorkspaceNav';
function setup(){render(<MemoryRouter initialEntries={['/base64']}><WorkspaceNav/><main id="workspace-main" tabIndex={-1}>Content</main></MemoryRouter>);}
it('marks the current tool and returns focus to the toggle on Escape',()=>{setup();const toggle=screen.getByRole('button',{name:'Tool navigation'});fireEvent.click(toggle);expect(toggle).toHaveAttribute('aria-expanded','true');const selected=screen.getByRole('link',{name:'Base64 Codec'});expect(selected).toHaveAttribute('aria-current','page');selected.focus();fireEvent.keyDown(selected,{key:'Escape'});expect(toggle).toHaveAttribute('aria-expanded','false');expect(toggle).toHaveFocus();});
it('closes on route selection and moves focus to the work area',async()=>{setup();const toggle=screen.getByRole('button',{name:'Tool navigation'});fireEvent.click(toggle);fireEvent.click(screen.getByRole('link',{name:'Subnet Calculator'}));expect(toggle).toHaveAttribute('aria-expanded','false');await waitFor(()=>expect(screen.getByRole('main')).toHaveFocus());expect(screen.getByRole('link',{name:'Subnet Calculator'})).toHaveAttribute('aria-current','page');});
