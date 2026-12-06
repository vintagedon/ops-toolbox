/**
 * @file PasswordGenerator.jsx
 * @description Cryptographic password/passphrase generator with entropy display and strength indicator
 * @author vintagedon
 * @license MIT
 * @see https://github.com/radioastronomyio/ops-toolbox
 */

import { useState, useEffect, useRef } from 'react';
import { ShieldCheck, SlidersHorizontal, KeyRound, RefreshCw } from 'lucide-react';
import { generatePassword, calculateEntropy, buildCharset, generatePassphrase, calculatePassphraseEntropy, generateBatch, MAX_PADDING_DIGITS } from '../lib/password.js';
import { serializeSecretBatchCsv } from '../lib/secretBatch.js';
import { DEFAULT_WORDLIST_ID, WORDLIST_OPTIONS, SEPARATOR_OPTIONS, evaluateSeparatorPolicy, loadWordlist } from '../lib/wordlists.js';
import { useClipboard } from '../hooks/useClipboard';
import CopyButton from '../components/CopyButton';
import ErrorBanner from '../components/ErrorBanner';

const ALL_SEPARATORS_OFFERED = SEPARATOR_OPTIONS.map((option) => ({ ...option, available: true, reason: null }));

export default function PasswordGenerator() {
  const [mode, setMode] = useState('password'); // 'password' | 'passphrase'

  // Password mode state
  const [length, setLength] = useState(24);
  const [uppercase, setUppercase] = useState(true);
  const [lowercase, setLowercase] = useState(true);
  const [numeric, setNumeric] = useState(true);
  const [special, setSpecial] = useState(true);

  // Passphrase mode state
  const [wordCount, setWordCount] = useState(6);
  const [wordlistId, setWordlistId] = useState(DEFAULT_WORDLIST_ID);
  const [separator, setSeparator] = useState('-');
  const [separatorOptions, setSeparatorOptions] = useState(ALL_SEPARATORS_OFFERED);
  const [separatorNotice, setSeparatorNotice] = useState(null);
  const [capitalize, setCapitalize] = useState(false);
  const [numericPaddingEnabled, setNumericPaddingEnabled] = useState(false);
  const [paddingDigits, setPaddingDigits] = useState(1);

  const [count, setCount] = useState(1);
  const [results, setResults] = useState([]);
  const [error, setError] = useState(null);
  const [isLoadingWordlist, setIsLoadingWordlist] = useState(false);
  const { copy, copied } = useClipboard();
  // Incremented on every generation request and by effect cleanup; an in-flight
  // load applies its state only while its request is still the newest one.
  const requestIdRef = useRef(0);
  const output = results[0]?.value ?? '';
  const entropy = results[0]?.entropy ?? 0;

  const generatePassphraseResults = async () => {
    const requestId = ++requestIdRef.current;
    setIsLoadingWordlist(true);
    setError(null);
    try {
      const wordlist = await loadWordlist(wordlistId);
      if (requestIdRef.current !== requestId) return;

      // A separator is selectable only when every word sequence stays
      // recoverable from the output; a withdrawn selection resolves to the
      // first available separator instead of ever generating from it.
      const offered = evaluateSeparatorPolicy(wordlist, capitalize);
      setSeparatorOptions(offered);
      const withdrawn = offered.filter((option) => !option.available);
      setSeparatorNotice(withdrawn.length > 0
        ? `Not offered with this list and capitalization: ${withdrawn.map((option) => option.label).join(', ')} — ${withdrawn[0].reason}.`
        : null);
      const selected = offered.find((option) => option.value === separator);
      if (!selected.available) {
        const fallback = offered.find((option) => option.available);
        if (!fallback) {
          setError('No separator can be offered for this wordlist and capitalization');
          setResults([]);
          return;
        }
        setSeparator(fallback.value);
        return;
      }

      const appliedPaddingDigits = numericPaddingEnabled ? paddingDigits : 0;
      setResults(generateBatch(
        count,
        () => generatePassphrase(wordCount, separator, capitalize, wordlist, appliedPaddingDigits),
        calculatePassphraseEntropy(wordCount, wordlist.length, appliedPaddingDigits),
      ));
    } catch (err) {
      if (requestIdRef.current !== requestId) return;
      setError(err.message);
      setResults([]);
    } finally {
      if (requestIdRef.current === requestId) {
        setIsLoadingWordlist(false);
      }
    }
  };

  // Auto-generate on any option change; entropy = log2(charset^length)
  useEffect(() => {
    if (mode === 'password') {
      const options = { uppercase, lowercase, numeric, special };
      const charset = buildCharset(options);
      if (length && charset) {
        try {
          setResults(generateBatch(
            count,
            () => generatePassword(length, options),
            (value) => calculateEntropy(value.length, charset.length),
          ));
          setError(null);
        } catch (err) {
          setError(err.message);
          setResults([]);
        }
      } else {
        setError('Enable at least one character set');
        setResults([]);
      }
      setIsLoadingWordlist(false);
      return;
    }

    generatePassphraseResults();
    return () => {
      requestIdRef.current += 1;
    };
  }, [mode, length, uppercase, lowercase, numeric, special, wordCount, wordlistId, separator, capitalize, numericPaddingEnabled, paddingDigits, count]);

  const handleRegenerate = () => {
    if (mode === 'password') {
      const options = { uppercase, lowercase, numeric, special };
      const charset = buildCharset(options);
      if (charset) {
        try {
          setResults(generateBatch(
            count,
            () => generatePassword(length, options),
            (value) => calculateEntropy(value.length, charset.length),
          ));
          setError(null);
        } catch (err) {
          setError(err.message);
          setResults([]);
        }
      }
    } else {
      generatePassphraseResults();
    }
  };

  const handleDownloadCsv = () => {
    const csv = serializeSecretBatchCsv(results);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `generated-${mode}s.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="workbench-tool">
      <header className="workbench-header">
        <div>
          <p className="workspace-kicker">SECURITY</p>
          <h1>Password Generator</h1>
          <p>Generate passwords, passphrases, or a batch of unique values.</p>
        </div>
        <span className="workbench-metadata"><ShieldCheck size={16} aria-hidden="true"/> Runs locally</span>
      </header>

      <div className="workbench-grid">
        <section className="workbench-panel" aria-labelledby="password-configure">
          <header><h2 id="password-configure">Configure</h2><SlidersHorizontal size={17} aria-hidden="true"/></header>
          <div className="workbench-panel-body">
            <div className="workbench-mode" role="group" aria-label="Generation mode">
              <button onClick={() => setMode('password')} aria-pressed={mode === 'password'}>Password</button>
              <button onClick={() => setMode('passphrase')} aria-pressed={mode === 'passphrase'}>Passphrase</button>
            </div>

            <div className="space-y-4">
              {mode === 'password' ? (
                <>
                  {/* Length slider */}
                  <div>
                    <label htmlFor="length-slider" className="block text-sm font-medium text-text-secondary mb-2">
                      Password Length
                    </label>
                    <input
                      id="length-slider"
                      type="range"
                      min="8"
                      max="128"
                      value={length}
                      onChange={(e) => setLength(parseInt(e.target.value))}
                      className="w-full h-2 bg-surface-1 accent-accent focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                    />
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-sm text-text-secondary">{length} characters</span>
                    </div>
                  </div>

                  {/* Character pool toggles */}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => setUppercase(!uppercase)}
                      aria-pressed={uppercase}
                      className={`px-4 py-2 rounded-md font-mono ${uppercase ? 'bg-accent border-accent text-on-fill' : 'bg-surface-2 border-border-subtle text-text-secondary'}`}
                    >
                      Uppercase
                    </button>
                    <button
                      onClick={() => setLowercase(!lowercase)}
                      aria-pressed={lowercase}
                      className={`px-4 py-2 rounded-md font-mono ${lowercase ? 'bg-accent border-accent text-on-fill' : 'bg-surface-2 border-border-subtle text-text-secondary'}`}
                    >
                      Lowercase
                    </button>
                    <button
                      onClick={() => setNumeric(!numeric)}
                      aria-pressed={numeric}
                      className={`px-4 py-2 rounded-md font-mono ${numeric ? 'bg-accent border-accent text-on-fill' : 'bg-surface-2 border-border-subtle text-text-secondary'}`}
                    >
                      0-9
                    </button>
                    <button
                      onClick={() => setSpecial(!special)}
                      aria-pressed={special}
                      className={`px-4 py-2 rounded-md font-mono ${special ? 'bg-accent border-accent text-on-fill' : 'bg-surface-2 border-border-subtle text-text-secondary'}`}
                    >
                      !@#$%^&*()
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Wordlist selector */}
                  <div>
                    <label htmlFor="wordlist-selector" className="block text-sm font-medium text-text-secondary mb-2">
                      Wordlist
                    </label>
                    <select
                      id="wordlist-selector"
                      value={wordlistId}
                      onChange={(e) => setWordlistId(e.target.value)}
                      className="workspace-field w-full"
                    >
                      {WORDLIST_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>{option.label}</option>
                      ))}
                    </select>
                    <p className="mt-2 text-sm text-text-secondary">
                      Larger lists provide more entropy per randomly selected word.
                    </p>
                  </div>

                  <div className="workbench-fields">
                    <div>
                      <label htmlFor="word-count-slider" className="block text-sm font-medium text-text-secondary mb-2">Word Count</label>
                      <input id="word-count-slider" type="range" min="3" max="12" value={wordCount}
                        onChange={event => setWordCount(Number.parseInt(event.target.value, 10))}
                        className="w-full accent-accent" />
                      <p className="text-sm text-text-secondary">{wordCount} words</p>
                    </div>
                    <div>
                      <label htmlFor="separator-selector" className="block text-sm font-medium text-text-secondary mb-2">Separator</label>
                      <select id="separator-selector" value={separator} onChange={event => setSeparator(event.target.value)}
                        className="workspace-field w-full">
                        {separatorOptions.map(option => (
                          <option key={option.label} value={option.value} disabled={!option.available}>{option.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {separatorNotice && <p role="note" className="text-sm text-status-warning">{separatorNotice}</p>}

                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={capitalize} onChange={event => setCapitalize(event.target.checked)}
                      className="h-4 w-4 accent-accent" />
                    Capitalize first letter of each word
                  </label>

                  <div className="space-y-2">
                    <div className="workbench-fields items-end">
                      <label htmlFor="numeric-padding" className="flex items-center gap-2 py-2 text-sm">
                        <input id="numeric-padding" type="checkbox" checked={numericPaddingEnabled}
                          onChange={event => setNumericPaddingEnabled(event.target.checked)} className="h-4 w-4 accent-accent" />
                        Append numeric padding
                      </label>
                      <div>
                        <label htmlFor="padding-digits" className="block text-sm font-medium text-text-secondary mb-1">Padding digits</label>
                        <input id="padding-digits" type="number" min="1" max={MAX_PADDING_DIGITS} value={paddingDigits}
                          disabled={!numericPaddingEnabled}
                          onChange={event => {
                            const parsed = Number.parseInt(event.target.value, 10) || 1;
                            setPaddingDigits(Math.min(MAX_PADDING_DIGITS, Math.max(1, parsed)));
                          }}
                          className="workspace-field w-24 disabled:opacity-50" />
                      </div>
                    </div>
                    <p className="text-sm text-text-secondary">
                      Numeric padding helps satisfy password rules. Each random digit adds about 3.3 bits of entropy; another word adds about 10–13 bits, depending on the wordlist.
                    </p>
                  </div>
                </>
              )}

              {/* Generation count */}
              <div className="pt-3 border-t border-[var(--workspace-line)]">
                <label htmlFor="generation-count" className="block text-sm font-medium text-text-secondary mb-2">
                  Generation Count
                </label>
                <input
                  id="generation-count"
                  type="number"
                  min="1"
                  max="50"
                  value={count}
                  onChange={(e) => {
                    const nextCount = Number.parseInt(e.target.value, 10) || 1;
                    setCount(Math.min(50, Math.max(1, nextCount)));
                  }}
                  className="workspace-field w-24"
                />
                <p className="mt-2 text-sm text-text-secondary">Generate one value or a distinct batch of up to 50.</p>
              </div>

              <button onClick={handleRegenerate} disabled={isLoadingWordlist} className="workspace-primary w-full">
                <RefreshCw size={16} aria-hidden="true"/> {isLoadingWordlist ? 'Loading wordlist…' : 'Regenerate'}
              </button>
            </div>
          </div>
        </section>

        <section className="workbench-panel" aria-labelledby="password-result">
          <header><h2 id="password-result">Result</h2><KeyRound size={17} aria-hidden="true"/></header>
          <div className="workbench-panel-body space-y-4">
            <ErrorBanner message={error} />

            {isLoadingWordlist && (
              <div role="status" className="p-4 bg-surface-1 border border-border-subtle rounded-md text-text-secondary">
                Loading selected wordlist…
              </div>
            )}

            {!output && !error && (
              <div className="p-6 bg-surface-1 border border-border-subtle rounded-md text-text-secondary">
                <p>Adjust settings and click Regenerate to create a password.</p>
              </div>
            )}

            {output && count === 1 && !isLoadingWordlist && (
              <>
                <div className="workbench-output">
                  <h3 className="text-xs text-text-secondary mb-2">{mode === 'passphrase' ? 'Generated Passphrase' : 'Generated Password'}</h3>
                  <pre className="font-mono text-text-primary">{output}</pre>
                </div>
                <div className="workbench-strength">
                  <h3 className="text-sm text-text-secondary">Password Entropy</h3>
                  <p className="font-mono text-base font-semibold">{entropy} bits</p>
                  <p className="text-sm">
                    {entropy >= 80 ? <span className="text-status-success">Strong password</span>
                      : entropy >= 60 ? <span className="text-status-warning">Moderate password</span>
                        : <span className="text-status-error">Weak password</span>}
                  </p>
                </div>
              </>
            )}

            {results.length > 1 && !isLoadingWordlist && (
              <>
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-text-primary mb-2">
                    Generated {mode === 'passphrase' ? 'Passphrase' : 'Password'} Batch
                  </h3>
                  <p className="text-text-secondary text-sm">Each row is generated independently and includes its entropy estimate.</p>
                </div>

                <div className="overflow-x-auto border border-border-subtle rounded-md">
                  <table className="w-full text-left">
                    <caption className="sr-only">Generated {mode} batch</caption>
                    <thead className="bg-surface-2 text-text-secondary">
                      <tr>
                        <th scope="col" className="px-3 py-2 text-sm font-medium">#</th>
                        <th scope="col" className="px-3 py-2 text-sm font-medium">Value</th>
                        <th scope="col" className="px-3 py-2 text-sm font-medium whitespace-nowrap">Entropy (bits)</th>
                        <th scope="col" className="px-3 py-2 text-sm font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle bg-surface-1">
                      {results.map((result, index) => (
                        <tr key={result.value}>
                          <td className="px-3 py-3 text-sm text-text-secondary">{index + 1}</td>
                          <td className="px-3 py-3">
                            <code className="font-mono text-sm text-text-primary break-all">{result.value}</code>
                          </td>
                          <td className="px-3 py-3 text-sm text-status-success whitespace-nowrap">{result.entropy} bits</td>
                          <td className="px-3 py-3">
                            <CopyButton text={result.value} label={`Copy row ${index + 1}`} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            <div className="flex flex-wrap gap-2">
              {count === 1 ? (
                <button
                  onClick={() => copy(output)}
                  disabled={!output || copied || isLoadingWordlist}
                  className="workspace-primary"
                >
                  {copied ? 'Copied!' : 'Copy to Clipboard'}
                </button>
              ) : (
                <>
                  <button
                    onClick={() => copy(results.map(({ value }) => value).join('\n'))}
                    disabled={isLoadingWordlist || results.length === 0 || copied}
                    className="workspace-primary"
                  >
                    {copied ? 'Copied!' : 'Copy All'}
                  </button>
                  <button
                    onClick={handleDownloadCsv}
                    disabled={isLoadingWordlist || results.length === 0}
                    className="workspace-secondary"
                  >
                    Download CSV
                  </button>
                </>
              )}
            </div>
            {count > 1 && <p role="note" className="text-sm text-status-warning">
              Caution: a downloaded CSV contains unencrypted secrets on disk. Store or delete it carefully.
            </p>}
          </div>
        </section>
      </div>
      <div className="workbench-support"><ShieldCheck size={16} aria-hidden="true"/>
        Generated on this device. Copy or save only the values you need.
      </div>
    </div>
  );
}
