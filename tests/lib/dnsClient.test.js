/** @file Deterministic DNS transport and request-lifecycle contract tests. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as dns from '../../src/lib/dnsClient.js';
const packet = {Status:0, TC:false, RD:true, RA:true, AD:false, CD:false, Question:[{name:'example.com',type:1}], Answer:[{name:'example.com',type:1,TTL:60,data:'192.0.2.1'}]};
const response = (body = packet) => ({ok:true,status:200,json:async () => body});
const deferred = () => { let resolve, reject; const promise = new Promise((yes,no) => {resolve=yes;reject=no;}); return {promise,resolve,reject}; };
afterEach(() => vi.useRealTimers());

describe('lookupDns', () => {
  it.each([['\u212A.example', 'A'], ['example.com', 'N\u017F']])('never transmits non-ASCII input that case-folds to ASCII: %s / %s', async (domain, type) => {
    const fetchImpl=vi.fn(async () => response());
    expect(await dns.lookupDns(domain,type,{fetchImpl})).toMatchObject({status:'invalid-input'});
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it.each([['A',1],['AAAA',28],['CNAME',5],['MX',15],['NS',2],['TXT',16]])('sends only normalized name/type for %s to the approved endpoint', async (type,typeCode) => {
    const fetchImpl = vi.fn(async () => response({...packet,Question:[{name:'example.com',type:typeCode}],Answer:[]}));
    expect(await dns.lookupDns(' EXAMPLE.COM. ',type,{fetchImpl})).toMatchObject({status:'empty',query:{name:'example.com',type},provider:'Cloudflare'});
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith(`https://cloudflare-dns.com/dns-query?name=example.com&type=${type}`, {method:'GET',headers:{Accept:'application/dns-json'},credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:expect.any(AbortSignal)});
  });
  it('rejects invalid input without a network request', async () => {
    const fetchImpl=vi.fn();
    expect(await dns.lookupDns('https://example.com','A',{fetchImpl})).toMatchObject({status:'invalid-input'});
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it('reports HTTP error without reading or echoing the provider body', async () => {
    const json=vi.fn();
    const fetchImpl=vi.fn(async () => ({ok:false,status:429,json}));
    expect(await dns.lookupDns('example.com','A',{fetchImpl})).toMatchObject({status:'http-error',httpStatus:429});
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(json).not.toHaveBeenCalled();
  });
  it('reports network failure without leaking exception text or retrying', async () => {
    const fetchImpl=vi.fn(async () => { throw new TypeError('secret submitted value'); });
    const result=await dns.lookupDns('example.com','A',{fetchImpl});
    expect(result.status).toBe('network-error');
    expect(JSON.stringify(result)).not.toContain('secret submitted value');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
  it.each([async () => {throw new SyntaxError('bad json');},async () => ({Status:0})])('reports malformed response %#', async json => {
    expect(await dns.lookupDns('example.com','A',{fetchImpl:async () => ({ok:true,status:200,json})})).toMatchObject({status:'malformed-response'});
  });
  it('distinguishes body download/network failure from malformed JSON', async () => {
    expect(await dns.lookupDns('example.com','A',{fetchImpl:async () => ({ok:true,status:200,json:async () => {throw new TypeError('stream failed');}})})).toMatchObject({status:'network-error'});
  });
  it.each(['fetch','body'])('bounds stalled %s to 10 seconds even if transport ignores abort', async stage => {
    vi.useFakeTimers();
    let signal;
    const fetchImpl=vi.fn((url,options) => {signal=options.signal;return stage==='fetch' ? new Promise(()=>{}) : Promise.resolve({ok:true,status:200,json:()=>new Promise(()=>{})});});
    const pending=dns.lookupDns('example.com','A',{fetchImpl});
    await vi.advanceTimersByTimeAsync(9999);
    expect(signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await pending).toMatchObject({status:'timeout'});
    expect(signal.aborted).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('cancels promptly even if transport ignores abort', async () => {
    const controller=new AbortController(); let signal;
    const pending=dns.lookupDns('example.com','A',{signal:controller.signal,fetchImpl:(url,options)=>{signal=options.signal;return new Promise(()=>{});}});
    controller.abort();
    expect(await pending).toMatchObject({status:'cancelled'});
    expect(signal.aborted).toBe(true);
  });
  it('does not send a request when already cancelled', async () => {
    const controller=new AbortController();controller.abort();const fetchImpl=vi.fn();
    expect(await dns.lookupDns('example.com','A',{signal:controller.signal,fetchImpl})).toMatchObject({status:'cancelled'});
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it('cleans up timer and caller listener after success', async () => {
    vi.useFakeTimers();const controller=new AbortController();const remove=vi.spyOn(controller.signal,'removeEventListener');
    expect(await dns.lookupDns('example.com','A',{signal:controller.signal,fetchImpl:async()=>response()})).toMatchObject({status:'success'});
    expect(vi.getTimerCount()).toBe(0);expect(remove).toHaveBeenCalledWith('abort',expect.any(Function));
  });
});

describe('createDnsLookupController', () => {
  it('never requests on construction, cancellation or disposal', () => {
    const fetchImpl=vi.fn();const client=dns.createDnsLookupController({fetchImpl});
    client.cancel();client.dispose();expect(fetchImpl).not.toHaveBeenCalled();
  });
  it.each(['success','failure'])('suppresses an old %s after a newer success', async ending => {
    const old=deferred();let oldSignal;
    const fetchImpl=vi.fn().mockImplementationOnce((url,options)=>{oldSignal=options.signal;return old.promise;}).mockResolvedValueOnce(response());
    const client=dns.createDnsLookupController({fetchImpl});
    const first=client.lookup('example.com','A');
    expect(await client.lookup('example.com','A')).toMatchObject({status:'success'});
    if(ending==='success')old.resolve(response());else old.reject(new Error('old failure'));
    expect(await first).toBeNull();expect(oldSignal.aborted).toBe(true);
  });
  it('new invalid input supersedes an old request without sending another', async () => {
    const fetchImpl=vi.fn(()=>new Promise(()=>{}));const client=dns.createDnsLookupController({fetchImpl});
    const first=client.lookup('example.com','A');
    expect(await client.lookup('bad/url','A')).toMatchObject({status:'invalid-input'});
    expect(await first).toBeNull();expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
  it('returns cancellation for the current request', async () => {
    const client=dns.createDnsLookupController({fetchImpl:()=>new Promise(()=>{})});const pending=client.lookup('example.com','A');client.cancel();
    expect(await pending).toMatchObject({status:'cancelled'});
  });
  it('disposal suppresses results and subsequent calls for unmount cleanup', async () => {
    const fetchImpl=vi.fn(()=>new Promise(()=>{}));const client=dns.createDnsLookupController({fetchImpl});
    const pending=client.lookup('example.com','A');client.dispose();
    expect(await pending).toBeNull();expect(await client.lookup('example.com','A')).toBeNull();expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
