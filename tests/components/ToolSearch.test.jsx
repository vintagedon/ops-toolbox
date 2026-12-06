/** @file Search keyboard behavior without stealing editable or IME input. */
import { describe,it,expect,vi } from 'vitest';
import { render,screen,fireEvent } from '@testing-library/react';
import { MemoryRouter,useLocation } from 'react-router-dom';
import { useState } from 'react';
import ToolSearch from '../../src/components/ToolSearch';
function Harness({firstPath='/base64'}){const [query,setQuery]=useState('');const location=useLocation();return <><ToolSearch query={query} onQueryChange={setQuery} firstPath={firstPath}/><output>{location.pathname}</output><textarea aria-label="Other text"/><input aria-label="Other input"/><select aria-label="Other select"><option>One</option></select><div contentEditable suppressContentEditableWarning data-testid="editable">Edit</div><button>Elsewhere</button></>;}
const setup=props=>render(<MemoryRouter><Harness {...props}/></MemoryRouter>);
describe('ToolSearch',()=>{
 it('focuses on slash outside editable controls and opens the first match on Enter',()=>{setup();screen.getByRole('button').focus();fireEvent.keyDown(document,{key:'/'});const search=screen.getByRole('searchbox');expect(search).toHaveFocus();fireEvent.change(search,{target:{value:'base'}});fireEvent.keyDown(search,{key:'Enter'});expect(screen.getByRole('status')).toHaveTextContent('/base64');});
 it('clears on Escape without moving focus and does not navigate an empty result',()=>{setup({firstPath:null});const search=screen.getByRole('searchbox');search.focus();fireEvent.change(search,{target:{value:'nothing'}});fireEvent.keyDown(search,{key:'Enter'});expect(screen.getByRole('status')).toHaveTextContent(/^\/$/);fireEvent.keyDown(search,{key:'Escape'});expect(search).toHaveValue('');expect(search).toHaveFocus();});
 it.each(['Other text','Other input','Other select'])('does not capture slash from %s',label=>{setup();const target=screen.getByLabelText(label);target.focus();fireEvent.keyDown(target,{key:'/'});expect(target).toHaveFocus();});
 it('ignores contenteditable and IME composition',()=>{setup();const editable=screen.getByTestId('editable');editable.focus();fireEvent.keyDown(editable,{key:'/'});expect(editable).toHaveFocus();const button=screen.getByRole('button');button.focus();fireEvent.keyDown(button,{key:'/',isComposing:true});expect(button).toHaveFocus();});
});
