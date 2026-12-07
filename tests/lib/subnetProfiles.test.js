import { describe, it, expect } from 'vitest';
import { parseCIDR } from '../../src/lib/subnet.js';
import { getProfile, validatePrefix, evaluateSubnet, isPrivateSubnet } from '../../src/lib/subnetProfiles.js';

const subnet = cidr => parseCIDR(cidr);
describe('bundled provider rules', () => {
  it.each([['generic', 254, 2], ['aws', 251, 5], ['azure', 251, 5], ['gcp', 252, 4]])('%s /24 separates assignable and reserved', (profile, assignable, reserved) => {
    expect(evaluateSubnet(subnet('10.0.0.0/24'), profile)).toMatchObject({ valid: true, total: 256, reserved, assignable });
  });
  it.each([['generic', 0, 32], ['aws', 16, 28], ['azure', 2, 29], ['gcp', 4, 29]])('%s prefix bounds are independent of private scope', (id, min, max) => {
    expect(validatePrefix(min, id)).toBe(true);
    expect(validatePrefix(max, id)).toBe(true);
    expect(validatePrefix(min - 1, id)).toBe(false);
    expect(validatePrefix(max + 1, id)).toBe(false);
  });
  it.each(['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'])('accepts containment in %s', cidr => expect(isPrivateSubnet(subnet(cidr))).toBe(true));
  it.each(['10.0.0.0/7', '172.16.0.0/11', '192.168.0.0/15', '100.64.0.0/10', '8.8.8.8/32'])('rejects scope %s even if provider supports broader ranges', cidr => {
    expect(isPrivateSubnet(subnet(cidr))).toBe(false);
    expect(evaluateSubnet(subnet(cidr), 'azure').errors).toContain('private-scope');
  });
  it('keeps generic /0-/32 arithmetic and no negative cloud capacity on invalid tiny ranges', () => {
    expect(evaluateSubnet(subnet('0.0.0.0/0'), 'generic')).toMatchObject({ total: 4294967296, reserved: 2, assignable: 4294967294 });
    expect(evaluateSubnet(subnet('255.255.255.255/31'), 'generic')).toMatchObject({ total: 2, reserved: 0, assignable: 2 });
    expect(evaluateSubnet(subnet('255.255.255.255/32'), 'generic')).toMatchObject({ total: 1, reserved: 0, assignable: 1 });
    expect(evaluateSubnet(subnet('10.0.0.0/32'), 'aws')).toMatchObject({ valid: false, reserved: null, assignable: null });
  });
  it('rejects unknown names including object prototype keys', () => {
    expect(() => getProfile('toString')).toThrow();
    expect(() => getProfile('other')).toThrow();
  });
});
