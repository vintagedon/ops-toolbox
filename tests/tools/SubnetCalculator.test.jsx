/** @file Cloud subnet planner workspace and generic compatibility tests. @license MIT */
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import SubnetCalculator from '../../src/tools/SubnetCalculator.jsx';

const edit = (name, value) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const press = (name) => fireEvent.click(screen.getByRole('button', { name, exact: true }));
const rowPicker = (cidr) => within(screen.getByRole('table', { name: 'Leaf subnets' })).getByRole('button', { name: cidr });
const mapPicker = (cidr) => within(screen.getByRole('group', { name: 'Proportional subnet map' })).getByRole('button', { name: 'Select '+cidr });

afterEach(() => vi.restoreAllMocks());

describe('SubnetCalculator', () => {
  it('opens the workspace with the original generic network and capacity', () => {
    render(<SubnetCalculator />);
    expect(screen.getByRole('heading', { name: 'Subnet Calculator' })).toBeVisible();
    expect(screen.getByLabelText('Network Address')).toHaveValue('10.0.0.0');
    expect(screen.getByLabelText('/ Prefix')).toHaveValue(16);
    expect(rowPicker('10.0.0.0/16')).toHaveAttribute('aria-pressed', 'true');
    expect(within(screen.getByRole('region', { name: 'Capacity' })).getByText('65,534')).toBeVisible();
  });

  it('canonicalizes host input, then leaves the plan intact on an invalid CIDR', () => {
    render(<SubnetCalculator />);
    edit('Network Address', '192.168.1.129');
    edit('/ Prefix', '25');
    press('Go');
    expect(screen.getByText(/Normalized to 192\.168\.1\.128\/25/)).toBeVisible();
    expect(rowPicker('192.168.1.128/25')).toBeVisible();
    edit('Network Address', '192x.168.1.129');
    press('Go');
    expect(screen.getByRole('alert')).toHaveTextContent(/Invalid CIDR/);
    expect(rowPicker('192.168.1.128/25')).toBeVisible();
  });

  it('splits and joins the generic network with shared table and map selection', () => {
    render(<SubnetCalculator />);
    press('Split');
    expect(rowPicker('10.0.0.0/17')).toHaveAttribute('aria-pressed', 'true');
    const mapFirst = mapPicker('10.0.0.0/17');
    const mapSecond = mapPicker('10.0.128.0/17');
    expect(mapFirst).toHaveAttribute('width', mapSecond.getAttribute('width'));
    fireEvent.keyDown(mapFirst, { key: 'ArrowRight' });
    expect(mapSecond).toHaveFocus();
    expect(rowPicker('10.0.128.0/17')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(rowPicker('10.0.0.0/17'));
    expect(mapFirst).toHaveAttribute('aria-pressed', 'true');
    press('Join');
    expect(rowPicker('10.0.0.0/16')).toBeVisible();
    press('Undo');
    expect(rowPicker('10.0.128.0/17')).toBeVisible();
  });

  it('preserves annotated descendants on cancel and restores them when undoing a confirmed join', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<SubnetCalculator />);
    press('Split');
    edit('Subnet note', 'Reserve for office');
    press('Join');
    expect(rowPicker('10.0.0.0/17')).toBeVisible();
    expect(screen.getByLabelText('Subnet note')).toHaveValue('Reserve for office');
    press('Join');
    expect(rowPicker('10.0.0.0/16')).toBeVisible();
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(confirm).toHaveBeenLastCalledWith(expect.stringMatching(/discard.*notes/i));
    press('Undo');
    expect(screen.getByLabelText('Subnet note')).toHaveValue('Reserve for office');
  });

  it('keeps notes and inputs when an AWS profile invalidates a leaf, and undo restores Generic', () => {
    render(<SubnetCalculator />);
    edit('/ Prefix', '29');
    press('Go');
    edit('Subnet note', 'Keep this note');
    edit('Planning profile', 'aws');
    expect(screen.getByText('Plan needs validation')).toBeVisible();
    expect(screen.getByText(/AWS allows \/16 to \/28/)).toBeVisible();
    expect(screen.getByLabelText('Subnet note')).toHaveValue('Keep this note');
    expect(screen.getByLabelText('/ Prefix')).toHaveValue(29);
    press('Undo');
    expect(screen.getByLabelText('Planning profile')).toHaveValue('generic');
    expect(screen.queryByText('Plan needs validation')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Subnet note')).toHaveValue('Keep this note');
  });

  it.each([['generic','254'],['aws','251'],['azure','251'],['gcp','252']])('shows the correct /24 capacity under %s', (profile, assignable) => {
    render(<SubnetCalculator />);
    edit('/ Prefix', '24');
    press('Go');
    edit('Planning profile', profile);
    const totals = within(screen.getByRole('region', { name: 'Capacity' }));
    expect(totals.getByText(assignable, { exact: true })).toBeVisible();
  });

  it('keeps a smaller leaf proportional and reachable through a labeled scrollable table', () => {
    render(<SubnetCalculator />);
    press('Split');
    press('Split');
    const smaller = Number(mapPicker('10.0.0.0/18').getAttribute('width'));
    const bigger = Number(mapPicker('10.0.128.0/17').getAttribute('width'));
    expect(bigger).toBe(smaller*2);
    const scroll = screen.getByRole('region', { name: 'Scrollable subnet table' });
    expect(scroll).toHaveAttribute('tabindex','0');
    fireEvent.click(rowPicker('10.0.0.0/18'));
    expect(mapPicker('10.0.0.0/18')).toHaveAttribute('aria-pressed','true');
  });
});
