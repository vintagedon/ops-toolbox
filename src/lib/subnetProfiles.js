/**
 * @file subnetProfiles.js
 * @description Bundled IPv4 provider rules; no runtime rule fetches or deployment certification
 * @license MIT
 */
import { getSubnetInfo } from './subnet.js';

export const RULE_REVISION = '2026-12-05.1';
export const RULE_VERIFIED_DATE = '2026-12-05';
export const PRIVATE_SCOPE_MESSAGE = 'Cloud planning supports standard private IPv4 within one RFC1918 block only.';
const profiles = {
  generic: { label: 'Generic', minPrefix: 0, maxPrefix: 32, firstReserved: 1, lastReserved: 1, source: 'https://www.rfc-editor.org/rfc/rfc3021' },
  aws: { label: 'AWS', minPrefix: 16, maxPrefix: 28, firstReserved: 4, lastReserved: 1, source: 'https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html' },
  azure: { label: 'Azure', minPrefix: 2, maxPrefix: 29, firstReserved: 4, lastReserved: 1, source: 'https://learn.microsoft.com/en-us/azure/virtual-network/virtual-networks-faq' },
  gcp: { label: 'GCP primary', minPrefix: 4, maxPrefix: 29, firstReserved: 2, lastReserved: 2, source: 'https://docs.cloud.google.com/vpc/docs/subnets' },
};
export const SUBNET_PROFILES = Object.freeze(Object.fromEntries(Object.entries(profiles).map(([id, rule]) => [id, Object.freeze({ id, ...rule, revision: RULE_REVISION, verifiedDate: RULE_VERIFIED_DATE })])));

/** Reject unknown profiles, including inherited Object keys. */
export function getProfile(id) {
  if (typeof id !== 'string' || !Object.hasOwn(SUBNET_PROFILES, id)) throw new Error('Unknown subnet profile');
  return SUBNET_PROFILES[id];
}

/** Provider size limits, deliberately separate from this planner's private scope. */
export function validatePrefix(prefix, profile) {
  const rule = getProfile(profile);
  return Number.isInteger(prefix) && prefix >= rule.minPrefix && prefix <= rule.maxPrefix;
}

/** Entire canonical range must fit in a single RFC1918 block. */
export function isPrivateSubnet({ network, prefix }) {
  const info = getSubnetInfo(network, prefix);
  return [[167772160, 184549375], [2886729728, 2887778303], [3232235520, 3232301055]]
    .some(([first, last]) => info.network >= first && info.broadcast <= last);
}

/** Invalid cloud ranges have no capacity claim; containers are evaluated by the plan. */
export function evaluateSubnet(node, profile = 'generic') {
  const rule = getProfile(profile);
  const info = getSubnetInfo(node.network, node.prefix);
  const total = 2 ** (32 - node.prefix);
  const errors = [];
  if (!validatePrefix(node.prefix, profile)) errors.push('prefix-size');
  if (profile !== 'generic' && !isPrivateSubnet(node)) errors.push('private-scope');
  const reserved = errors.length ? null : profile === 'generic' && node.prefix >= 31 ? 0 : rule.firstReserved + rule.lastReserved;
  return { total, reserved, assignable: reserved === null ? null : total - reserved, valid: errors.length === 0, errors, network: info.network, prefix: node.prefix };
}
