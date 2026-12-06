import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import FileHashCalculator from '../../src/tools/FileHashCalculator.jsx';

describe('FileHashCalculator', () => {
  it('renders without crashing', () => {
    render(<FileHashCalculator />);
    expect(screen.getByText('File Hash Calculator')).toBeInTheDocument();
  });

  it('renders drop zone', () => {
    render(<FileHashCalculator />);
    expect(screen.getByText(/drop.*file|drag.*file|click.*browse/i)).toBeInTheDocument();
  });

  it('all four algorithm checkboxes are checked by default', () => {
    render(<FileHashCalculator />);
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes.length).toBeGreaterThanOrEqual(4);
    checkboxes.slice(0, 4).forEach(cb => expect(cb).toBeChecked());
  });

  it('expected hash input field is present', () => {
    render(<FileHashCalculator />);
    expect(screen.getByPlaceholderText(/expected|paste.*hash/i)).toBeInTheDocument();
  });

  it('no hash results shown before a file is selected', () => {
    render(<FileHashCalculator />);
    // Results table is not shown, but algorithm labels in checkboxes may be
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('prompts for an algorithm when a file is loaded and none are selected', async () => {
    const { container } = render(<FileHashCalculator />);
    for (const option of screen.getAllByRole('checkbox')) fireEvent.click(option);
    fireEvent.change(container.querySelector('input[type=file]'), {
      target: { files: [new File(['abc'], 'example.txt', { type: 'text/plain' })] },
    });
    const result = within(screen.getByRole('region', { name: 'Digests' }));
    expect(await result.findByText('Select at least one algorithm to calculate a digest.')).toBeInTheDocument();
    expect(result.queryByRole('table')).not.toBeInTheDocument();
  });
});
