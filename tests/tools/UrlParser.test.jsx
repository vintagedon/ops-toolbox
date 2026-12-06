import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import UrlParser from '../../src/tools/UrlParser.jsx';

describe('UrlParser', () => {
  it('renders without crashing', () => {
    render(<UrlParser />);
    expect(screen.getByText('URL Parser')).toBeInTheDocument();
  });

  it('displays parsed components for valid URL (default loaded)', () => {
    render(<UrlParser />);
    // Default URL is https://example.com:8080/...
    expect(screen.getByText('example.com')).toBeInTheDocument();
    expect(screen.getByText('https:')).toBeInTheDocument();
  });

  it('shows an invalid-input result instead of the first-use prompt', async () => {
    render(<UrlParser />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'not a url' } });
    expect(await screen.findByText('Invalid URL format')).toBeInTheDocument();
    const result = within(screen.getByRole('region', { name: 'Result' }));
    expect(result.getByText('Enter a valid URL to see its components.')).toBeInTheDocument();
    expect(result.queryByText('Enter a URL to inspect its components.')).not.toBeInTheDocument();
  });
});
