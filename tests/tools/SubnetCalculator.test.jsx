/** @file Cloud subnet planner workspace and generic compatibility tests. @license MIT */
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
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

  it('shows the exact assignable range under the selected profile', () => {
    render(<SubnetCalculator />);
    edit('/ Prefix', '24');
    press('Go');
    expect(screen.getByText('10.0.0.1 – 10.0.0.254',{exact:true})).toBeVisible();
    edit('Planning profile','aws');
    expect(screen.getByText('10.0.0.4 – 10.0.0.254',{exact:true})).toBeVisible();
    edit('Planning profile','gcp');
    expect(screen.getByText('10.0.0.2 – 10.0.0.253',{exact:true})).toBeVisible();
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

describe('planner portability controls', () => {
  const fileInput = () => screen.getByLabelText('Plan JSON file');
  const bytes = text => new TextEncoder().encode(text);
  const file = (text, size = bytes(text).length, name = 'office.json') =>
    ({ name, size, arrayBuffer: vi.fn(async () => bytes(text).buffer) });
  const load = value => fireEvent.change(fileInput(), {target:{files:[value]}});
  const action = name => screen.getByRole('button', {name, exact:true});
  const json = (overrides = {}) => JSON.stringify({
    schemaVersion:1, ruleRevision:'2026-12-05.1', profile:'azure',
    root:{network:167777280,prefix:24,note:'Imported office',children:null},
    ...overrides
  });

  it('loads a known plan, recomputes forged totals, and clears prior undo', async () => {
    render(<SubnetCalculator />);
    press('Split');
    load(file(json({total:999, assignable:1})));
    expect(await screen.findByText('Loaded office.json.')).toBeVisible();
    expect(screen.getByLabelText('Network Address')).toHaveValue('10.0.20.0');
    expect(screen.getByLabelText('/ Prefix')).toHaveValue(24);
    expect(screen.getByLabelText('Planning profile')).toHaveValue('azure');
    expect(screen.getByLabelText('Subnet note')).toHaveValue('Imported office');
    expect(within(screen.getByRole('region',{name:'Capacity'})).getByText('251')).toBeVisible();
    expect(action('Undo')).toBeDisabled();
  });

  it.each([
    ['malformed JSON', '{'],
    ['unknown version',json({schemaVersion:2})],
    ['unknown rule revision',json({ruleRevision:'unknown'})],
  ])('preserves selection, notes and undo after %s', async (_, text) => {
    render(<SubnetCalculator />);
    press('Split');
    fireEvent.click(rowPicker('10.0.128.0/17'));
    edit('Subnet note', 'Keep this');
    load(file(text));
    expect(await screen.findByRole('alert')).toBeVisible();
    expect(rowPicker('10.0.128.0/17')).toHaveAttribute('aria-pressed','true');
    expect(screen.getByLabelText('Subnet note')).toHaveValue('Keep this');
    expect(action('Undo')).toBeEnabled();
    press('Undo');
    expect(rowPicker('10.0.0.0/16')).toBeVisible();
  });

  it('rejects an oversized file before reading any bytes', async () => {
    render(<SubnetCalculator />);
    const oversized = file('{}', 2 * 1024 * 1024 + 1);
    load(oversized);
    expect(await screen.findByRole('alert')).toHaveTextContent(/2 MiB/);
    expect(oversized.arrayBuffer).not.toHaveBeenCalled();
    expect(rowPicker('10.0.0.0/16')).toBeVisible();
  });

  it('rejects invalid UTF-8 without replacing the current plan or notes', async () => {
    render(<SubnetCalculator />);
    press('Split');
    edit('Subnet note','Keep the local note');
    const invalid = bytes(json());
    invalid[json().indexOf('Imported office')] = 0xff;
    const invalidFile = {...file(json()),arrayBuffer:vi.fn(async()=>invalid.buffer)};
    load(invalidFile);
    expect(await screen.findByText(/plan file must contain valid UTF-8/i)).toBeVisible();
    expect(screen.getByLabelText('Subnet note')).toHaveValue('Keep the local note');
    expect(action('Undo')).toBeEnabled();
  });

  it('ignores stale loads after choosing a newer file or editing the current plan', async () => {
    render(<SubnetCalculator />);
    let resolveFirst;
    let resolveLast;
    load({name:'slow.json',size:100,arrayBuffer:()=>new Promise(resolve=>{resolveFirst=resolve;})});
    load(file(json(),100,'newer.json'));
    expect(await screen.findByText('Loaded newer.json.')).toBeVisible();
    await act(async ()=>resolveFirst(bytes(json({profile:'aws'})).buffer));
    expect(screen.getByLabelText('Planning profile')).toHaveValue('azure');
    load({name:'last.json',size:100,arrayBuffer:()=>new Promise(resolve=>{resolveLast=resolve;})});
    edit('Subnet note', 'Edited while reading');
    await act(async ()=>resolveLast(bytes(json({profile:'gcp'})).buffer));
    expect(screen.getByLabelText('Subnet note')).toHaveValue('Edited while reading');
  });

  it.each(['invalid reset', 'invalid split'])('keeps a pending file read after an %s rejects without changing the plan', async failure => {
    render(<SubnetCalculator />);
    if (failure === 'invalid reset') {
      edit('Network Address', 'not an address');
    } else {
      edit('/ Prefix', '28');
      press('Go');
      edit('Planning profile', 'aws');
    }
    let finishRead;
    load({name:'pending.json',size:100,arrayBuffer:()=>new Promise(resolve=>{finishRead=resolve;})});
    press(failure === 'invalid reset' ? 'Go' : 'Split');
    expect(screen.getByRole('alert')).toHaveTextContent(failure === 'invalid reset' ? /Invalid CIDR/ : /profile-invalid children/);
    expect(screen.getByText('Reading pending.json…')).toBeVisible();
    await act(async () => finishRead(bytes(json()).buffer));
    expect(screen.getByText('Loaded pending.json.')).toBeVisible();
    expect(screen.getByLabelText('Subnet note')).toHaveValue('Imported office');
  });

  it('keeps JSON Save available for an invalid plan but disables CSV, SVG and print', async () => {
    render(<SubnetCalculator />);
    load(file(json({ profile:'aws', root:{network:167777280,prefix:29,note:'Keep the invalid work',children:null} })));
    expect(await screen.findByText('Plan needs validation')).toBeVisible();
    expect(action('Save JSON')).toBeEnabled();
    for (const name of ['Export CSV','Export SVG','Print plan']) expect(action(name)).toBeDisabled();
    expect(screen.getByLabelText('Subnet note')).toHaveValue('Keep the invalid work');
  });

  it('names and types each download and invokes the browser print action', () => {
    const createObjectURL = vi.fn(()=>'blob:plan');
    vi.stubGlobal('URL',Object.assign(class extends URL {},{createObjectURL,revokeObjectURL:vi.fn()}));
    const downloads = [];
    vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(function(){downloads.push(this.download);});
    const print = vi.spyOn(window,'print').mockImplementation(()=>{});
    try {
      render(<SubnetCalculator />);
      for (const action of ['Save JSON','Export CSV','Export SVG','Print plan']) press(action);
      expect(downloads).toEqual(['subnet-plan-10.0.0.0-16.json','subnet-plan-10.0.0.0-16.csv','subnet-plan-10.0.0.0-16.svg']);
      expect(createObjectURL.mock.calls.map(([blob])=>blob.type)).toEqual(['application/json','text/csv;charset=utf-8','image/svg+xml']);
      expect(print).toHaveBeenCalledOnce();
    } finally { vi.unstubAllGlobals(); }
  });
});
