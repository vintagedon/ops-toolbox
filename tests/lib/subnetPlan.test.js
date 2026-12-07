import { describe, it, expect } from 'vitest';
import { createPlan, applyPlanAction, inspectPlan, validateTree, planFromTree, nodeId } from '../../src/lib/subnetPlan.js';
const act = (state, action) => {
  const result = applyPlanAction(state, action);
  expect(result.error).toBeNull();
  return result.state;
};
const split = state => act(state, { type: 'split', id: nodeId(state.root) });

describe('immutable bounded planner', () => {
  it('normalizes input while retaining the input and normalization notice', () => {
    const state = createPlan('192.168.1.129/25');
    expect(state.root.network).toBe(3232235904);
    expect(state.input).toBe('192.168.1.129/25');
    expect(state.normalized).toBe(true);
    expect(state.selection).toBe('192.168.1.128/25');
    expect(() => createPlan('8.8.8.0/24', 'aws')).toThrow(/private/i);
  });
  it('splits /0 into unsigned halves and supports one-step undo', () => {
    const before = createPlan('0.0.0.0/0');
    const after = split(before);
    expect(after.root.children.map(n => n.network)).toEqual([0, 2147483648]);
    expect(before.root.children).toBeNull();
    const undone = act(after, { type: 'undo' });
    expect(undone.root).toEqual(before.root);
    expect(undone.undo).toBeNull();
  });
  it('refuses invalid children without modifying the state or undo', () => {
    const state = createPlan('10.0.0.0/28', 'aws');
    const result = applyPlanAction(state, { type: 'split', id: state.selection });
    expect(result.error).toMatch(/profile/i);
    expect(result.state).toBe(state);
  });
  it('counts reservations only in leaves even when the AWS container is too large', () => {
    const state = split(createPlan('10.0.0.0/15', 'aws'));
    expect(inspectPlan(state)).toMatchObject({ valid: true, total: 131072, reserved: 10, assignable: 131062, leafCount: 2, nodeCount: 3 });
  });
  it('preserves notes/input on invalid profile change and restores profile and tree on undo', () => {
    let state = createPlan('10.0.0.1/30');
    state = act(state, { type: 'note', id: state.selection, note: 'keep <script>&' });
    const changed = act(state, { type: 'profile', profile: 'aws' });
    expect(changed.root).toEqual(state.root);
    expect(changed.input).toBe(state.input);
    expect(inspectPlan(changed).leaves[0].valid).toBe(false);
    expect(act(changed, { type: 'undo' })).toMatchObject({ profile: 'generic', root: state.root });
  });
  it('marks cloud scope invalid after changing a public generic plan', () => {
    const state = act(createPlan('8.8.8.0/24'), { type: 'profile', profile: 'azure' });
    expect(inspectPlan(state).leaves[0].errors).toContain('private-scope');
  });
  it.each(['profile switch', 'imported tree'])('refuses locally private children in an out-of-scope root after %s', origin => {
    const generic = split(createPlan('10.0.0.0/7'));
    const state = origin === 'profile switch'
      ? act(generic, { type: 'profile', profile: 'azure' })
      : planFromTree(generic.root, 'azure');
    expect(inspectPlan(state).leaves[0].errors).toContain('private-scope');
    const result = applyPlanAction(state, { type: 'split', id: '10.0.0.0/8' });
    expect(result.error).toMatch(/private IPv4/i);
    expect(result.state).toBe(state);
  });
  it('requires confirmation before descendant note loss, cancellation is exact, undo restores notes', () => {
    let state = split(createPlan('10.0.0.0/24'));
    state = act(state, { type: 'note', id: '10.0.0.0/25', note: 'child' });
    const pending = applyPlanAction(state, { type: 'join', id: '10.0.0.0/24' });
    expect(pending.requiresConfirmation).toBe(true);
    expect(pending.state).toBe(state);
    expect(applyPlanAction(state, { type: 'join', id: '10.0.0.0/24', confirmed: false }).state).toBe(state);
    const joined = act(state, { type: 'join', id: '10.0.0.0/24', confirmed: true });
    expect(joined.root.children).toBeNull();
    expect(act(joined, { type: 'undo' }).root.children[0].note).toBe('child');
  });
  it('reset establishes a new baseline and bad operations preserve selection/undo', () => {
    const state = split(createPlan('10.0.0.0/24'));
    expect(applyPlanAction(state, { type: 'split', id: 'unknown' }).state).toBe(state);
    expect(applyPlanAction(state, { type: 'reset', cidr: 'invalid' }).state).toBe(state);
    expect(act(state, { type: 'reset', cidr: '192.168.0.0/16', profile: 'gcp' })).toMatchObject({ undo: null, selection: '192.168.0.0/16', profile: 'gcp' });
  });
  it('accepts exactly 1024 leaves and rejects the 1025th without mutation', () => {
    function fixture(network, prefix) {
      return { network, prefix, note: '', children: prefix === 26 ? null : [fixture(network, prefix + 1), fixture(network + 2 ** (31 - prefix), prefix + 1)] };
    }
    let state = planFromTree(fixture(167772160, 16), 'generic');
    state = act(state, { type: 'join', id: '10.0.0.0/25' });
    expect(inspectPlan(state).leafCount).toBe(1023);
    state = act(state, { type: 'split', id: '10.0.0.0/25' });
    expect(inspectPlan(state)).toMatchObject({ leafCount: 1024, nodeCount: 2047, valid: true });
    const result = applyPlanAction(state, { type: 'split', id: '10.0.0.0/26' });
    expect(result.error).toMatch(/1,024/);
    expect(result.state).toBe(state);
  });
  it('rejects malformed pairings, cycles, nonnumeric fields and impossible depth', () => {
    const root = split(createPlan('10.0.0.0/24')).root;
    expect(() => validateTree({ ...root, children: [root.children[0], root.children[0]] })).toThrow();
    expect(() => validateTree({ ...root, children: [root, root] })).toThrow();
    expect(() => validateTree({ ...root, prefix: '24' })).toThrow();
    expect(() => validateTree({ ...root, prefix: 33 })).toThrow();
  });
});
