/**
 * @file dnsClient.js
 * @description Explicit Cloudflare DNS request adapter and latest-request lifecycle
 * @license MIT
 */

import { DnsLookupError, normalizeDnsQuery, normalizeDnsResponse } from './dnsLookup.js';

export const DNS_PROVIDER = Object.freeze({ name: 'Cloudflare', endpoint: 'https://cloudflare-dns.com/dns-query' });
export const DNS_TIMEOUT_MS = 10_000;

const failure = (status, extra = {}) => ({status, provider: DNS_PROVIDER.name, ...extra});

/**
 * One explicit lookup; no effects occur when this module is imported.
 * Only name/type are transmitted, to the fixed endpoint. The ten-second deadline
 * includes body reading and settles even when an injected transport ignores abort.
 * Browser/network exceptions are categorized without exposing their message text.
 */
export async function lookupDns(domain, type, { signal, fetchImpl = globalThis.fetch } = {}) {
  let query;
  try {
    query = normalizeDnsQuery(domain, type);
  } catch (error) {
    if (error instanceof DnsLookupError) return failure(error.code);
    throw error;
  }
  if (signal?.aborted) return failure('cancelled');
  const controller = new AbortController();
  let stop;
  const stopped = new Promise(resolve => { stop = resolve; });
  const cancel = () => {
    stop(failure('cancelled'));
    controller.abort();
  };
  signal?.addEventListener('abort', cancel, {once: true});
  const timer = setTimeout(() => {
    stop(failure('timeout'));
    controller.abort();
  }, DNS_TIMEOUT_MS);
  try {
    const operation = (async () => {
      const url = new URL(DNS_PROVIDER.endpoint);
      url.searchParams.set('name', query.name);
      url.searchParams.set('type', query.type);
      const response = await fetchImpl(url.toString(), {
        method: 'GET', headers: {Accept: 'application/dns-json'},
        credentials: 'omit', referrerPolicy: 'no-referrer',
        redirect: 'error', cache: 'no-store', signal: controller.signal,
      });
      if (!response.ok) return failure('http-error', {httpStatus: response.status});
      const body = await response.json();
      return {...normalizeDnsResponse(body, query), provider: DNS_PROVIDER.name};
    })();
    return await Promise.race([stopped, operation]);
  } catch (error) {
    if (error instanceof DnsLookupError) return failure(error.code);
    if (error instanceof SyntaxError) return failure('malformed-response');
    return failure('network-error');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

/**
 * Framework-independent lifecycle owner for one mounted DNS workspace.
 * Only lookup() sends requests. Awaited stale/disposed calls yield null; callers
 * must ignore null. cancel() returns cancellation through the current lookup.
 * Call dispose() on unmount, and create a new controller when mounting again.
 */
export function createDnsLookupController({fetchImpl = globalThis.fetch} = {}) {
  let generation = 0;
  let active;
  let disposed = false;
  return {
    async lookup(domain, type) {
      if (disposed) return null;
      const ownGeneration = ++generation;
      active?.abort();
      const controller = new AbortController();
      active = controller;
      const result = await lookupDns(domain, type, {fetchImpl, signal: controller.signal});
      if (disposed || ownGeneration !== generation) return null;
      active = undefined;
      return result;
    },
    cancel() { active?.abort(); },
    dispose() {
      disposed = true;
      ++generation;
      active?.abort();
      active = undefined;
    },
  };
}
