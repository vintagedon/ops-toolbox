/**
 * @file subnetPlan.js
 * @description Immutable bounded subnet plans, structural validation and one-step undo
 * @license MIT
 */
import { getSubnetInfo, parseCIDR, uint32ToIp } from './subnet.js';
import { evaluateSubnet, getProfile, isPrivateSubnet, PRIVATE_SCOPE_MESSAGE, RULE_REVISION } from './subnetProfiles.js';

export const PLAN_LIMITS = Object.freeze({ leaves: 1024, nodes: 2047, depth: 32 });
/** Stable identity is always derived from canonical address/prefix. */
export function nodeId(node) { return `${uint32ToIp(getSubnetInfo(node.network, node.prefix).network)}/${node.prefix}`; }

/**
 * Validate and copy a tree, dropping untrusted IDs/counts/other fields.
 * Exact binary child pairing implies containment, unique identity and no overlaps.
 * Nodes are counted before descent; depth is checked before recursion.
 */
export function validateTree(root) {
  let nodes = 0, leaves = 0;
  const seen = new Set();
  function visit(raw, depth, expected) {
    if (depth > PLAN_LIMITS.depth || ++nodes > PLAN_LIMITS.nodes) throw new Error('Plan exceeds depth or 2,047 node limit');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || seen.has(raw)) throw new Error('Invalid or repeated tree node');
    seen.add(raw);
    const { network, prefix, note, children } = raw;
    const info = getSubnetInfo(network, prefix);
    if (expected && (info.network !== expected.network || prefix !== expected.prefix)) throw new Error('Children must exactly partition their parent in address order');
    if (typeof note !== 'string') throw new Error('Node note must be text');
    if (children !== null && (!Array.isArray(children) || children.length !== 2 || prefix === 32)) throw new Error('Invalid binary children');
    const node = { network: info.network, prefix, note, children: null };
    if (children) {
      const childPrefix = prefix + 1;
      node.children = [
        visit(children[0], depth + 1, { network: info.network, prefix: childPrefix }),
        visit(children[1], depth + 1, { network: info.network + 2 ** (32 - childPrefix), prefix: childPrefix }),
      ];
    } else if (++leaves > PLAN_LIMITS.leaves) throw new Error('Plan exceeds 1,024 leaf limit');
    return node;
  }
  return visit(root, 0, null);
}

/** Build a load/reset baseline from validated structure, including invalid cloud plans. */
export function planFromTree(root, profile, { input = null, normalized = false } = {}) {
  getProfile(profile);
  const tree = validateTree(root);
  function wasNormalized(raw, canonical) {
    return raw.network !== canonical.network || Boolean(canonical.children?.some((child, index) => wasNormalized(raw.children[index], child)));
  }
  return { root: tree, profile, ruleRevision: RULE_REVISION, input: input ?? nodeId(tree), normalized: normalized || wasNormalized(root, tree), selection: nodeId(tree), undo: null };
}

/** New cloud inputs must fit the supported private scope; size-invalid leaves can be repaired. */
export function createPlan(cidr, profile = 'generic') {
  const parsed = parseCIDR(cidr);
  if (!parsed) throw new Error('Invalid CIDR: complete decimal IPv4 and /0–/32 required');
  getProfile(profile);
  if (profile !== 'generic' && !isPrivateSubnet(parsed)) throw new Error(PRIVATE_SCOPE_MESSAGE);
  return planFromTree({ ...parsed, note: '', children: null }, profile, { input: cidr, normalized: cidr.trim() !== nodeId(parsed) });
}

function inProfileScope(root, profile) {
  return profile === 'generic' || isPrivateSubnet(root);
}

/** Recompute leaf validity and totals; parent containers never reserve addresses. */
export function inspectPlan(state) {
  getProfile(state.profile);
  const root = validateTree(state.root);
  const leaves = [];
  let nodeCount = 0;
  const privateScope = inProfileScope(root, state.profile);
  function visit(node) {
    nodeCount++;
    if (node.children) return node.children.forEach(visit);
    const evaluated = evaluateSubnet(node, state.profile);
    if (!privateScope && !evaluated.errors.includes('private-scope')) evaluated.errors.push('private-scope');
    if (evaluated.errors.length) Object.assign(evaluated, { valid: false, reserved: null, assignable: null });
    leaves.push({ ...node, ...evaluated, id: nodeId(node) });
  }
  visit(root);
  const valid = leaves.every(leaf => leaf.valid);
  return { valid, needsValidation: !valid, leaves, leafCount: leaves.length, nodeCount, total: 2 ** (32 - root.prefix), reserved: valid ? leaves.reduce((sum, leaf) => sum + leaf.reserved, 0) : null, assignable: valid ? leaves.reduce((sum, leaf) => sum + leaf.assignable, 0) : null };
}

function findNode(root, id) {
  if (nodeId(root) === id) return root;
  return root.children ? findNode(root.children[0], id) || findNode(root.children[1], id) : null;
}
function replaceNode(root, id, replacement) {
  if (nodeId(root) === id) return replacement;
  if (!root.children) return root;
  return { ...root, children: root.children.map(child => replaceNode(child, id, replacement)) };
}
function hasNotes(node) { return node.note.length > 0 || Boolean(node.children?.some(hasNotes)); }
function checkpoint(state, patch) {
  const { undo, ...previous } = state;
  return { ...state, ...patch, undo: previous };
}

/**
 * Actions: split/join/profile (undoable), note/select, undo, reset.
 * A failed action or cancelled join returns the identical state, including undo/selection.
 * Join requests with descendant notes return requiresConfirmation until confirmed:true.
 */
export function applyPlanAction(state, action) {
  const ok = next => ({ state: next, error: null, requiresConfirmation: false });
  try {
    const summary = inspectPlan(state);
    if (action.type === 'reset') return ok(createPlan(action.cidr, action.profile ?? state.profile));
    if (action.type === 'undo') return ok(state.undo ? { ...state.undo, undo: null } : state);
    if (action.type === 'profile') {
      getProfile(action.profile);
      return ok(action.profile === state.profile ? state : checkpoint(state, { profile: action.profile }));
    }
    const node = findNode(state.root, action.id);
    if (!node) throw new Error('Unknown subnet identity');
    if (action.type === 'select') return ok({ ...state, selection: action.id });
    if (action.type === 'note') {
      if (typeof action.note !== 'string') throw new Error('Note must be text');
      return ok({ ...state, root: replaceNode(state.root, action.id, { ...node, note: action.note }) });
    }
    if (action.type === 'split') {
      if (node.children || node.prefix === 32) throw new Error('Only leaves smaller than /32 can split');
      if (summary.leafCount >= PLAN_LIMITS.leaves) throw new Error('Plan exceeds 1,024 leaf limit');
      if (!inProfileScope(state.root, state.profile)) throw new Error(PRIVATE_SCOPE_MESSAGE);
      const prefix = node.prefix + 1;
      const children = [node.network, node.network + 2 ** (32 - prefix)].map(network => ({ network, prefix, note: '', children: null }));
      if (children.some(child => !evaluateSubnet(child, state.profile).valid)) throw new Error('Split would produce profile-invalid children');
      return ok(checkpoint(state, { root: replaceNode(state.root, action.id, { ...node, children }), selection: nodeId(children[0]) }));
    }
    if (action.type === 'join') {
      if (!node.children) return ok(state);
      if (action.confirmed === false) return ok(state);
      if (node.children.some(hasNotes) && action.confirmed !== true) return { state, error: null, requiresConfirmation: true };
      return ok(checkpoint(state, { root: replaceNode(state.root, action.id, { ...node, children: null }), selection: action.id }));
    }
    throw new Error('Unknown plan action');
  } catch (error) { return { state, error: error.message, requiresConfirmation: false }; }
}
