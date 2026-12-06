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
  const rawName = typeof domain === 'string' ? domain.trim() : '';
  const rawType = typeof recordType === 'string' ? recordType.trim() : '';
  // Check before case conversion: Unicode Kelvin sign and long s fold to ASCII.
  if (/[^\x00-\x7f]/.test(rawName) || /[^\x00-\x7f]/.test(rawType)) {
    throw new DnsLookupError('invalid-input', 'Enter an ASCII hostname and choose A, AAAA, CNAME, MX, NS or TXT.');
  }
  const name = rawName.toLowerCase().replace(/\.$/, '');
  const type = rawType.toUpperCase();
  if (!name || name.length > 253 || !/[a-z]/.test(name)
    || !name.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
    || !Object.hasOwn(DNS_RECORD_TYPES, type)) {
    throw new DnsLookupError('invalid-input', 'Enter an ASCII hostname and choose A, AAAA, CNAME, MX, NS or TXT.');
  }
  return { name, type };
}

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isIntegerIn = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const malformed = () => new DnsLookupError('malformed-response', 'The DNS provider returned an invalid response.');

/**
 * Normalize the documented Cloudflare JSON shape into text-only answer rows.
 * Validate the echoed question against this request; never infer success from HTTP.
 * TXT and other RDATA remain strings, not HTML, links or executable markup.
 */
export function normalizeDnsResponse(body, inputQuery) {
  const query = normalizeDnsQuery(inputQuery.name, inputQuery.type);
  if (!isObject(body) || !isIntegerIn(body.Status, 0, 4095)
    || !Array.isArray(body.Question) || body.Question.length !== 1
    || !isObject(body.Question[0]) || typeof body.Question[0].name !== 'string'
    || body.Question[0].name.toLowerCase().replace(/\.$/, '') !== query.name
    || body.Question[0].type !== DNS_RECORD_TYPES[query.type]
    || ['TC', 'RD', 'RA', 'AD', 'CD'].some(key => body[key] !== undefined && typeof body[key] !== 'boolean')
    || (body.Answer !== undefined && !Array.isArray(body.Answer))) {
    throw malformed();
  }
  const answers = (body.Answer ?? []).map(record => {
    if (!isObject(record) || typeof record.name !== 'string' || !record.name
      || !isIntegerIn(record.type, 1, 65535) || !isIntegerIn(record.TTL, 0, 4294967295)
      || typeof record.data !== 'string') throw malformed();
    const type = Object.keys(DNS_RECORD_TYPES).find(key => DNS_RECORD_TYPES[key] === record.type)
      ?? `TYPE${record.type}`;
    return { name: record.name, type, typeCode: record.type, ttl: record.TTL, data: record.data };
  });
  const status = body.Status === 3 ? 'nxdomain' : body.Status !== 0 ? 'dns-error'
    : answers.length ? 'success' : 'empty';
  return { status, rcode: body.Status, query, answers, truncated: body.TC === true, authenticated: body.AD === true };
}

function csvCell(value) {
  const text = String(value);
  // Quote CSV syntax and neutralize spreadsheet formula/control-character prefixes.
  const safe = /^[\t\r\n]/.test(text) || /^\s*[=+@-]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Serialize only a selected, completed DNS response; this performs no I/O. */
export function serializeDnsCsv(result) {
  if (!result || !['success', 'empty', 'nxdomain', 'dns-error'].includes(result.status)
    || !Array.isArray(result.answers) || !result.query || typeof result.provider !== 'string') {
    throw new DnsLookupError('invalid-result', 'Select a completed DNS response to export.');
  }
  const prefix = [result.query.name, result.query.type, result.provider, result.status];
  const rows = result.answers.length
    ? result.answers.map(row => [...prefix, row.name, row.type, row.ttl, row.data])
    : [[...prefix, '', '', '', '']];
  return ['Query,Query type,Provider,Status,Name,Record type,TTL,Data',
    ...rows.map(row => row.map(csvCell).join(','))].join('\r\n');
}
