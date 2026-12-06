/** @file DNS input, response and export contract tests. */
import { describe, expect, it } from 'vitest';
import * as dns from '../../src/lib/dnsLookup.js';

describe('normalizeDnsQuery', () => {
  it.each(['A', 'AAAA', 'CNAME', 'MX', 'NS', 'TXT'])('normalizes the hostname and %s type', type => {
    expect(dns.normalizeDnsQuery(' Example.COM. ', type.toLowerCase())).toEqual({name:'example.com', type});
  });
  it.each(['com', 'xn--bcher-kva.example', 'a-b.example', '123.example'])('accepts ASCII hostname %s', name => {
    expect(dns.normalizeDnsQuery(name, 'A').name).toBe(name);
  });
  it.each(['', '.', 'a..com', 'example.com..', '-a.com', 'a-.com', 'a_b.com', '*.com', 'bücher.com', 'https://example.com', 'user:pass@example.com', 'example.com/a', 'example.com:443', 'example.com?x=1', 'example.com#x', 'example.com\\x', 'a b.com', 'a\n.com', '127.0.0.1', '::1', '123', null, {}, 'a'.repeat(64)+'.com'])('rejects invalid input %j locally', name => {
    expect(() => dns.normalizeDnsQuery(name, 'A')).toThrow();
  });
  it('checks total hostname length after removing one root dot', () => {
    const longest = ['a'.repeat(63), 'b'.repeat(63), 'c'.repeat(63), 'd'.repeat(61)].join('.');
    expect(dns.normalizeDnsQuery(longest+'.', 'TXT').name).toBe(longest);
    expect(() => dns.normalizeDnsQuery(longest+'e', 'TXT')).toThrow();
  });
  it.each(['ANY', 'SOA', 'A&name=evil.com', '', null, 1])('rejects unsupported type %j', type => {
    expect(() => dns.normalizeDnsQuery('example.com', type)).toThrow();
  });
});
