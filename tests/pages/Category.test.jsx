/** @file Category routes validate the slug against the selected registry. */
import { it,expect } from 'vitest';
import { render,screen } from '@testing-library/react';
import { MemoryRouter,Routes,Route } from 'react-router-dom';
import Category from '../../src/pages/Category';
function setup(path){render(<MemoryRouter initialEntries={[path]}><Routes><Route path="category/:slug" element={<Category/>}/></Routes></MemoryRouter>);}
it('scopes a known category to its tools',()=>{setup('/category/networking');expect(screen.getByRole('heading',{name:'Networking tools'})).toBeInTheDocument();expect(screen.getByRole('link',{name:'Subnet Calculator'})).toBeInTheDocument();expect(screen.queryByRole('link',{name:/Password Generator/})).not.toBeInTheDocument();});
it('does not render an unrestricted directory for an unknown slug',()=>{setup('/category/not-real');expect(screen.getByText('Tool Not Found')).toBeInTheDocument();expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();});
