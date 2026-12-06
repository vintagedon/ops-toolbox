/**
 * @file DnsLookup.jsx
 * @description Explicit connected DNS lookup workspace with cancellable requests and local exports
 * @license MIT
 */

import { useEffect, useRef, useState } from 'react';
import { ToolWorkbench, ToolPanel } from '../components/ToolWorkbench';
import CopyButton from '../components/CopyButton';
import ErrorBanner from '../components/ErrorBanner';
import ResultPanel from '../components/ResultPanel';
import { createDnsLookupController, DNS_PROVIDER, DNS_TIMEOUT_MS } from '../lib/dnsClient';
import { DNS_RECORD_TYPES, serializeDnsCsv } from '../lib/dnsLookup';

const completedStatuses = new Set(['success', 'empty', 'nxdomain', 'dns-error']);

function failureMessage(result) {
  switch (result?.status) {
    case 'invalid-input': return 'Enter a valid ASCII hostname, such as example.com. URLs, IP addresses and Unicode names are not accepted.';
    case 'http-error': return `Cloudflare returned HTTP ${result.httpStatus}. Try again later.`;
    case 'network-error': return 'Network request failed. Check your connection and try again. Local tools remain available.';
    case 'timeout': return `Lookup timed out after ${DNS_TIMEOUT_MS / 1000} seconds. You can try again.`;
    case 'malformed-response': return 'Cloudflare returned an invalid DNS response. No result is available.';
    default: return null;
  }
}

function resultStatus(result) {
  if (!result) return 'Ready for a lookup.';
  switch (result.status) {
    case 'success': return `Lookup complete. ${result.answers.length} answer${result.answers.length === 1 ? '' : 's'}.`;
    case 'empty': return 'No answers returned for this record type.';
    case 'nxdomain': return 'Domain not found (NXDOMAIN).';
    case 'dns-error': return `DNS response code ${result.rcode}. No successful lookup result.`;
    case 'cancelled': return 'Lookup cancelled.';
    default: return 'Lookup failed.';
  }
}

export default function DnsLookup() {
  const [domain, setDomain] = useState('');
  const [type, setType] = useState('A');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState(null);
  const clientRef = useRef(null);

  useEffect(() => {
    // Each setup gets a fresh owner: StrictMode cleanup must not poison its remount.
    const client = createDnsLookupController();
    clientRef.current = client;
    return () => {
      client.dispose();
      if (clientRef.current === client) clientRef.current = null;
    };
  }, []);

  async function lookUp(event) {
    event.preventDefault();
    const client = clientRef.current;
    if (!client) return;
    setResult(null);
    setPending(true);
    const next = await client.lookup(domain, type);
    if (next === null) return; // Superseded requests and disposed workspaces stay silent.
    setResult(next);
    setPending(false);
  }

  const completed = completedStatuses.has(result?.status) ? result : null;
  const csv = completed ? serializeDnsCsv(completed) : '';
  const error = failureMessage(result);

  function downloadCsv() {
    if (!csv) return;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'dns-lookup.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <ToolWorkbench toolId="dns-lookup" title="DNS Lookup"
      description={`Inspect DNS records using the ${DNS_PROVIDER.name} public resolver. This does not test reachability or validate a domain's security.`}>
      <ToolPanel title="Lookup request">
        <p id="dns-disclosure" className="text-text-primary text-sm border border-border bg-surface-1 rounded-md p-3">
          When you choose Look up, the domain and record type are sent to Cloudflare. The app does not save query history. Your other local tools process data in your browser.
        </p>
        <form onSubmit={lookUp} aria-describedby="dns-disclosure dns-domain-help" className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex-1 min-w-0 basis-64 block text-sm text-text-primary">
              Domain
              <input value={domain} onChange={event => setDomain(event.target.value)} type="text" autoComplete="off" autoCapitalize="none" spellCheck={false}
                placeholder="example.com" aria-describedby="dns-domain-help" className="mt-1 block w-full rounded border border-border bg-surface-1 px-3 py-2 font-mono text-text-primary placeholder:text-text-muted" />
            </label>
            <label className="block text-sm text-text-primary">
              Record type
              <select value={type} onChange={event => setType(event.target.value)} className="mt-1 block rounded border border-border bg-surface-1 px-3 py-2 text-text-primary">
                {Object.keys(DNS_RECORD_TYPES).map(recordType => <option key={recordType} value={recordType}>{recordType}</option>)}
              </select>
            </label>
            <button type="submit" className="rounded bg-accent px-4 py-2 text-sm font-medium text-on-fill hover:bg-accent-hover">Look up</button>
            {pending && <button type="button" onClick={() => clientRef.current?.cancel()} className="rounded border border-border bg-surface-1 px-4 py-2 text-sm text-text-primary hover:bg-surface-2">Cancel lookup</button>}
          </div>
          <p id="dns-domain-help" className="text-xs text-text-secondary">Use an ASCII hostname, including already encoded xn-- names, without a URL, port or path. Surrounding spaces and a final dot are normalized. Requests stop after {DNS_TIMEOUT_MS / 1000} seconds.</p>
        </form>
      </ToolPanel>

      <ToolPanel title="DNS result" kind="result">

        <p role="status" aria-live="polite" aria-atomic="true" className="text-sm text-text-primary">{pending ? 'Looking up… You can cancel or start another lookup.' : resultStatus(result)}</p>
        {error && <div role="alert"><ErrorBanner message={error} /></div>}

        {completed && <section aria-label="Completed DNS result" className="space-y-4 min-w-0">
          <ResultPanel label="Completed query" copyable={false} value={`Domain: ${completed.query.name}\nRecord type: ${completed.query.type}\nProvider: ${completed.provider}\nStatus: ${completed.status}`} />
          {completed.truncated && <p className="text-sm text-text-primary">The provider marked this response as truncated; some answers may be missing.</p>}
          {completed.answers.length > 0 && <div className="overflow-x-auto rounded border border-border" tabIndex={0} role="region" aria-label="DNS answer table, scroll horizontally if needed">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">DNS answers</caption>
              <thead className="bg-surface-2 text-text-primary"><tr>
                <th scope="col" className="p-3">Name</th><th scope="col" className="p-3">Type</th><th scope="col" className="p-3">TTL (seconds)</th><th scope="col" className="p-3">Data</th>
              </tr></thead>
              <tbody>{completed.answers.map((answer, index) => <tr key={index} className="border-t border-border bg-surface-1 text-text-primary">
                <th scope="row" className="p-3 font-mono font-normal align-top break-all">{answer.name}</th>
                <td className="p-3 align-top">{answer.type}</td><td className="p-3 font-mono align-top">{answer.ttl}</td>
                <td className="p-3 font-mono align-top whitespace-pre-wrap break-all">{answer.data}</td>
              </tr>)}</tbody>
            </table>
          </div>}
          <div className="flex flex-wrap gap-3">
            <CopyButton text={csv} label="Copy results" />
            <button type="button" onClick={downloadCsv} className="rounded border border-border bg-surface-1 px-3 py-1 text-xs text-text-primary hover:bg-surface-2">Download CSV</button>
          </div>
          <p className="text-xs text-text-secondary">Copy and download use this completed query, including its provider and status. Changing the form does not change these results until you choose Look up.</p>
        </section>}
      </ToolPanel>
    </ToolWorkbench>
  );
}
