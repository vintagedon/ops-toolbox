/**
 * @file dnsLookup.js
 * @description Pure DNS input validation and response normalization
 * @license MIT
 */

export const DNS_RECORD_TYPES = Object.freeze({ A: 1, AAAA: 28, CNAME: 5, MX: 15, NS: 2, TXT: 16 });

/** A stable error category; messages never echo submitted input/provider text. */
export class DnsLookupError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'DnsLookupError';
    this.code = code;
  }
}

/**
 * Accept ASCII hostname labels only (including already encoded IDN labels).
 * Trim surrounding whitespace, lowercase, and remove one optional root dot.
 * Reject IP literals, numeric-only names, URLs and DNS service/wildcard labels.
 */
export function normalizeDnsQuery(domain, recordType) {
  const name = typeof domain === 'string' ? domain.trim().toLowerCase().replace(/\.$/, '') : '';
  const type = typeof recordType === 'string' ? recordType.trim().toUpperCase() : '';
  if (!name || name.length > 253 || !/[a-z]/.test(name)
    || !name.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
    || !Object.hasOwn(DNS_RECORD_TYPES, type)) {
    throw new DnsLookupError('invalid-input', 'Enter an ASCII hostname and choose A, AAAA, CNAME, MX, NS or TXT.');
  }
  return { name, type };
}
