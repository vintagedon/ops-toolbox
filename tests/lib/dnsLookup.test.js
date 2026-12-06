/** @file DNS input, response and export contract tests. */
import { describe, expect, it } from 'vitest';
import * as dns from '../../src/lib/dnsLookup.js';

describe('normalizeDnsQuery', () => {
  it.each([['\u212A.example', 'A'], ['example.com', 'N\u017F']])('rejects non-ASCII before case conversion: %s / %s', (domain, type) => {
    expect(() => dns.normalizeDnsQuery(domain, type)).toThrow(expect.objectContaining({code:'invalid-input'}));
  });
  it('preserves surrounding Unicode whitespace trimming before ASCII validation', () => {
    expect(dns.normalizeDnsQuery('\u00a0EXAMPLE.COM.\u2003', '\u00a0 a \u2003')).toEqual({name:'example.com',type:'A'});
  });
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

const query = {name:'example.com', type:'A'};
const answer = {name:'example.com.', type:1, TTL:60, data:'192.0.2.1'};
const packet = (extra = {}) => ({Status:0, TC:false, RD:true, RA:true, AD:false, CD:false, Question:[{name:'example.com.',type:1}], Answer:[answer], ...extra});

describe('normalizeDnsResponse', () => {
  it.each([['A',1,'192.0.2.1'], ['AAAA',28,'2001:db8::1'], ['CNAME',5,'alias.example.'], ['MX',15,'10 mail.example.'], ['NS',2,'ns.example.'], ['TXT',16,'"<img src=x onerror=alert(1)>"']])('keeps %s answer data as plain text', (type, number, data) => {
    const result = dns.normalizeDnsResponse(packet({Question:[{name:'example.com', type:number}], Answer:[{...answer,type:number,data}]}), {name:'example.com',type});
    expect(result).toMatchObject({status:'success',rcode:0,query:{name:'example.com',type},answers:[{name:'example.com.',type,typeCode:number,ttl:60,data}],truncated:false});
  });
  it('retains a CNAME chain and unknown answer types without interpreting text', () => {
    const result = dns.normalizeDnsResponse(packet({Answer:[{...answer,type:5,data:'alias.example.'},{...answer,type:65400,data:'\\# 2 abcd'}]}), query);
    expect(result.answers.map(row => row.type)).toEqual(['CNAME','TYPE65400']);
  });
  it.each([undefined, []])('distinguishes an empty success when Answer is %j', Answer => {
    expect(dns.normalizeDnsResponse(packet({Answer}), query).status).toBe('empty');
  });
  it('distinguishes NXDOMAIN and resolver failure from empty success', () => {
    expect(dns.normalizeDnsResponse(packet({Status:3,Answer:[]}),query)).toMatchObject({status:'nxdomain',rcode:3});
    expect(dns.normalizeDnsResponse(packet({Status:2,Answer:[]}),query)).toMatchObject({status:'dns-error',rcode:2});
  });
  it('preserves truncation and DNSSEC status without claiming reachability', () => {
    expect(dns.normalizeDnsResponse(packet({TC:true,AD:true}),query)).toMatchObject({truncated:true,authenticated:true});
  });
  it.each([null, [], {}, packet({Status:'0'}), packet({Status:-1}), packet({Status:4096}), packet({Question:[]}), packet({Question:[{name:'other.com',type:1}]}), packet({Question:[{name:'example.com',type:28}]}), packet({Answer:null}), packet({Answer:{}}), packet({Answer:[null]}), packet({Answer:[{...answer,TTL:-1}]}), packet({Answer:[{...answer,TTL:1.2}]}), packet({Answer:[{...answer,TTL:4294967296}]}), packet({Answer:[{...answer,type:0}]}), packet({Answer:[{...answer,data:{html:'x'}}]}), packet({Answer:[{...answer,name:''}]}), packet({TC:'false'})])('rejects malformed/mismatched packet %#', body => {
    expect(() => dns.normalizeDnsResponse(body,query)).toThrow(expect.objectContaining({code:'malformed-response'}));
  });
});

describe('serializeDnsCsv', () => {
  it('escapes text and neutralizes spreadsheet formulas without requesting anything', () => {
    const result = { ...dns.normalizeDnsResponse(packet({Answer:[{...answer,type:16,data:'  =HYPERLINK("bad")\n,next'}]}),query), provider:'Cloudflare' };
    expect(dns.serializeDnsCsv(result)).toBe('Query,Query type,Provider,Status,Name,Record type,TTL,Data\r\n"example.com","A","Cloudflare","success","example.com.","TXT","60","\'  =HYPERLINK(""bad"")\n,next"');
  });
  it.each(['+cmd', '-cmd', '@cmd', '\t=cmd', '\rcmd', '\ncmd'])('neutralizes hostile cell %j', data => {
    const result = {...dns.normalizeDnsResponse(packet({Answer:[{...answer,data}]}),query),provider:'Cloudflare'};
    expect(dns.serializeDnsCsv(result)).toContain(`"'${data}"`);
  });
  it('includes selected query/status for an empty result', () => {
    expect(dns.serializeDnsCsv({...dns.normalizeDnsResponse(packet({Answer:[]}),query),provider:'Cloudflare'})).toContain('"example.com","A","Cloudflare","empty","","","",""');
  });
  it.each([null,{status:'pending'},{status:'cancelled'},{status:'network-error'}])('rejects non-result export %j', result => {
    expect(() => dns.serializeDnsCsv(result)).toThrow();
  });
});
