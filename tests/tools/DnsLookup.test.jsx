/** @file DNS workspace explicit-action, lifecycle, inert rendering and export contracts. */
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import DnsLookup from '../../src/tools/DnsLookup';
import { DNS_RECORD_TYPES } from '../../src/lib/dnsLookup';

const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const packet = (name = 'example.com', type = 'A', data = '192.0.2.1', extra = {}) => ({
  Status: 0, Question: [{ name, type: DNS_RECORD_TYPES[type] }],
  Answer: [{ name, type: DNS_RECORD_TYPES[type], TTL: 60, data }], ...extra,
});
const response = body => ({ ok: true, status: 200, json: async () => body });
const enter = (name = 'example.com', type = 'A') => {
  fireEvent.change(screen.getByLabelText('Domain'), { target: { value: name } });
  fireEvent.change(screen.getByLabelText('Record type'), { target: { value: type } });
};
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Look up', exact: true }));
const readBlob = blob => new Promise((resolve, reject) => {
  const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsText(blob);
});
let fetchMock, clipboard;
beforeEach(() => {
  fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
  clipboard = vi.fn().mockResolvedValue();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: clipboard }, configurable: true });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('DNS workspace', () => {
  it('discloses the provider and waits for an explicit action, including under StrictMode', async () => {
    fetchMock.mockResolvedValue(response(packet()));
    const view = render(<StrictMode><DnsLookup /></StrictMode>);
    expect(screen.getByText(/sent to Cloudflare/i)).toBeInTheDocument();
    expect(screen.getByText(/ASCII hostname/i)).toBeInTheDocument();
    enter(); view.rerender(<StrictMode><DnsLookup /></StrictMode>);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Copy results' })).not.toBeInTheDocument();
    submit(); expect(await screen.findByText('192.0.2.1')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(Object.entries(DNS_RECORD_TYPES))('queries %s with only normalized name and type', async (type, code) => {
    fetchMock.mockResolvedValue(response(packet('example.com', type, 'answer-value')));
    render(<DnsLookup />); enter(' EXAMPLE.COM. ', type); submit();
    expect(await screen.findByText('answer-value')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(`https://cloudflare-dns.com/dns-query?name=example.com&type=${type}`, expect.objectContaining({
      method: 'GET', headers: { Accept: 'application/dns-json' }, credentials: 'omit', referrerPolicy: 'no-referrer',
      redirect: 'error', cache: 'no-store', signal: expect.any(AbortSignal),
    }));
    const table = screen.getByRole('table', { name: 'DNS answers' });
    expect(within(table).getByText(type)).toBeInTheDocument();
    expect(within(table).getByText('60')).toBeInTheDocument();
    expect(code).toBeGreaterThan(0);
  });

  it.each(['https://user:password@example.com/path', 'K.example', '192.0.2.1', 'bad..example', ''])('rejects invalid domain %j locally', async name => {
    render(<DnsLookup />); enter(name); submit();
    expect(await screen.findByText(/Enter a valid ASCII hostname/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['empty', { Answer: [] }, /No answers returned/i],
    ['nxdomain', { Status: 3, Answer: [] }, /Domain not found \(NXDOMAIN\)/i],
    ['dns-error', { Status: 2, Answer: [] }, /DNS response code 2/i],
  ])('distinguishes completed %s and makes its metadata exportable', async (_, extra, message) => {
    fetchMock.mockResolvedValue(response(packet('example.com', 'A', '', extra)));
    render(<DnsLookup />); enter(); submit();
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download CSV' })).toBeEnabled();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it.each([
    ['HTTP', () => Promise.resolve({ ok: false, status: 429 }), /HTTP 429/i],
    ['network', () => Promise.reject(new TypeError('private transport detail')), /Network request failed/i],
    ['malformed', () => Promise.resolve(response({ Status: 0 })), /invalid DNS response/i],
    ['invalid JSON', () => Promise.resolve({ ok: true, json: async () => { throw new SyntaxError('private body'); } }), /invalid DNS response/i],
  ])('reports %s failure without a result or transport details', async (_, implementation, message) => {
    fetchMock.mockImplementation(implementation);
    render(<DnsLookup />); enter(); submit();
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Download CSV' })).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain('private');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('times out a pending request after ten seconds and enables another lookup', async () => {
    vi.useFakeTimers(); fetchMock.mockImplementation(() => new Promise(() => {}));
    render(<DnsLookup />); enter(); submit();
    expect(screen.getByRole('status')).toHaveTextContent(/Looking up/i);
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
    expect(screen.getByText(/timed out after 10 seconds/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel lookup' })).not.toBeInTheDocument();
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
    expect(screen.getByRole('button', { name: 'Look up', exact: true })).toBeEnabled();
  });

  it.each(['success', 'failure'])('cancels explicitly and ignores a subsequent %s', async ending => {
    const pending = deferred(); fetchMock.mockReturnValue(pending.promise);
    render(<DnsLookup />); enter(); submit(); fireEvent.click(screen.getByRole('button', { name: 'Cancel lookup' }));
    expect(await screen.findByText(/Lookup cancelled/i)).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
    await act(async () => { ending === 'success' ? pending.resolve(response(packet())) : pending.reject(new TypeError('late')); });
    expect(screen.getByRole('status')).toHaveTextContent(/Lookup cancelled/i);
    expect(screen.queryByText('192.0.2.1')).not.toBeInTheDocument();
  });

  it.each(['success', 'failure'])('unmount aborts and ignores a pending %s without affecting a new instance', async ending => {
    const old = deferred(); fetchMock.mockReturnValueOnce(old.promise).mockResolvedValueOnce(response(packet('new.example', 'A', '192.0.2.2')));
    const view = render(<StrictMode><DnsLookup /></StrictMode>); enter(); submit(); view.unmount();
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
    render(<StrictMode><DnsLookup /></StrictMode>); enter('new.example'); submit();
    expect(await screen.findByText('192.0.2.2')).toBeInTheDocument();
    await act(async () => { ending === 'success' ? old.resolve(response(packet())) : old.reject(new TypeError('late')); });
    expect(screen.getByText('192.0.2.2')).toBeInTheDocument(); expect(screen.queryByText('192.0.2.1')).not.toBeInTheDocument();
  });

  it.each(['success', 'failure'])('a newer lookup wins over an older %s, and pending exports disappear', async ending => {
    const old = deferred(); fetchMock.mockResolvedValueOnce(response(packet('first.example'))).mockReturnValueOnce(old.promise).mockResolvedValueOnce(response(packet('new.example', 'AAAA', '2001:db8::1')));
    render(<DnsLookup />); enter('first.example'); submit(); await screen.findByText('192.0.2.1');
    enter('old.example'); submit(); expect(screen.queryByRole('button', { name: 'Download CSV' })).not.toBeInTheDocument();
    enter('new.example', 'AAAA'); submit(); expect(await screen.findByText('2001:db8::1')).toBeInTheDocument();
    await act(async () => { ending === 'success' ? old.resolve(response(packet('old.example'))) : old.reject(new TypeError('late failure')); });
    fireEvent.click(screen.getByRole('button', { name: 'Copy results' }));
    await waitFor(() => expect(clipboard).toHaveBeenCalledTimes(1));
    expect(clipboard.mock.calls[0][0]).toContain('new.example'); expect(clipboard.mock.calls[0][0]).toContain('AAAA');
    expect(clipboard.mock.calls[0][0]).not.toContain('old.example'); expect(screen.queryByText('192.0.2.1')).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('keeps the newer request pending when cancellation settles the older request', async () => {
    const old = deferred(), newer = deferred();
    fetchMock.mockReturnValueOnce(old.promise).mockReturnValueOnce(newer.promise);
    render(<DnsLookup />); enter('old.example'); submit(); enter('new.example'); submit();
    await act(async () => { await Promise.resolve(); });
    expect(screen.getByRole('status')).toHaveTextContent(/Looking up/i);
    expect(screen.getByRole('button', { name: 'Cancel lookup' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Download CSV' })).not.toBeInTheDocument();
    await act(async () => { old.resolve(response(packet('old.example'))); });
    expect(screen.getByRole('status')).toHaveTextContent(/Looking up/i);
    await act(async () => { newer.resolve(response(packet('new.example', 'A', '192.0.2.9'))); });
    expect(await screen.findByText('192.0.2.9')).toBeInTheDocument();
  });

  it('renders hostile TXT as text, and downloads/copies only the completed query without fetching or persisting inputs', async () => {
    const hostile = '=HYPERLINK("https://example.com","<img src=x onerror=alert(1)>")';
    fetchMock.mockResolvedValue(response(packet('example.com', 'TXT', hostile)));
    let blob; const create = vi.fn(value => { blob = value; return 'blob:dns-result'; });
    const revoke = vi.fn(); vi.stubGlobal('URL', class extends URL { static createObjectURL = create; static revokeObjectURL = revoke; });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const storage = vi.spyOn(Storage.prototype, 'setItem'); const log = vi.spyOn(console, 'log');
    const originalUrl = window.location.href;
    const view = render(<DnsLookup />); enter('example.com', 'TXT'); submit();
    expect(await screen.findByText(hostile)).toBeInTheDocument(); expect(view.container.querySelector('img')).toBeNull();
    enter('not-submitted.example', 'MX');
    fireEvent.click(screen.getByRole('button', { name: 'Copy results' }));
    await waitFor(() => expect(clipboard).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Download CSV' }));
    const csv = await readBlob(blob);
    expect(csv).toBe(clipboard.mock.calls[0][0]); expect(csv).toContain('example.com'); expect(csv).toContain('TXT');
    expect(csv).toContain('Cloudflare'); expect(csv).toContain('"\'=HYPERLINK(""https://example.com""');
    expect(csv).not.toContain('not-submitted.example'); expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1); expect(revoke).toHaveBeenCalledWith('blob:dns-result');
    expect(storage).not.toHaveBeenCalled(); expect(log).not.toHaveBeenCalled(); expect(window.location.href).toBe(originalUrl);
  });
});
