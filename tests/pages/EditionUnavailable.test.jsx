/** @file Excluded connected routes explain the local edition without transmitting data. */
import {it,expect,vi} from 'vitest';
import {render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import EditionUnavailable from '../../src/pages/EditionUnavailable';
it('offers local navigation and a neutral explanation without provider details',()=>{
 const fetch=vi.spyOn(globalThis,'fetch');
 render(<MemoryRouter><EditionUnavailable/></MemoryRouter>);
 expect(screen.getByRole('heading',{name:'Unavailable in this edition'})).toBeInTheDocument();
 expect(screen.getByRole('link',{name:'Browse available tools'})).toHaveAttribute('href','/');
 expect(screen.queryByText(/Cloudflare|DNS Lookup/)).not.toBeInTheDocument();
 expect(fetch).not.toHaveBeenCalled();fetch.mockRestore();
});
