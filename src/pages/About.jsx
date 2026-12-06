/**
 * @file About.jsx
 * @description About page — a short portfolio narrative for ops-toolbox: what it is, the client-side posture, the stack, and outbound links to the repo and the consultancy.
 * @author vintagedon
 * @license MIT
 * @see https://github.com/radioastronomyio/ops-toolbox
 */

import { Link } from 'react-router-dom';
import {toolRegistry} from '../lib/toolRegistry';
import {edition} from 'virtual:edition';

const GITHUB = 'https://github.com/radioastronomyio/ops-toolbox';
const CONSULTING = 'https://donaldfountain.ai';

export default function About() {
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-semibold text-text-primary mb-4">About Ops Toolbox</h1>

      <div className="space-y-4 text-sm text-text-secondary leading-relaxed">
        <p>
          Ops Toolbox is a collection of {toolRegistry.length} small utilities for IT operations and platform
          engineering — network math, security parsing, data conversion, and developer helpers.
          Every tool runs entirely in the browser; no application backend is required.
        </p>
        {edition === 'full' ? <p>
          This is the full edition. Local tools process inputs on your device. DNS Lookup sends
          the entered domain and record type to Cloudflare only when you choose Look up.
          It needs a network connection and discloses the provider before sending. The app adds
          no query history or analytics. Local-only filters discovery; it does not isolate the network.
        </p> : <p>
          This is the airgap edition. It contains only tools that process locally and work
          without external connections. Serve the complete static package with an already
          available local HTTP server; its assets, fonts and wordlists are included.
        </p>}
        <p>
          It is built as a single-page React application — React 18 and Vite, Tailwind CSS, and
          Vitest. Each tool is lazy-loaded, theming is driven by a <code className="text-accent">data-theme</code> attribute
          with Light, Ember and Sea palettes plus a System preference. All computation lives in plain, testable
          functions separate from the UI.
        </p>
        <p>
          The full source is open. Read it, run it yourself, or self-host it behind your own perimeter.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={GITHUB}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center px-4 py-2 bg-accent hover:bg-accent-hover text-on-fill text-sm font-medium rounded-md transition-micro"
        >
          View on GitHub
        </a>
        <a
          href={CONSULTING}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center px-4 py-2 bg-surface-1 hover:bg-surface-2 border border-border text-text-primary text-sm font-medium rounded-md transition-micro"
        >
          Donald Fountain
        </a>
        <Link
          to="/"
          className="inline-flex items-center px-4 py-2 text-text-secondary hover:text-text-primary text-sm font-medium rounded-md transition-micro"
        >
          ← All Tools
        </Link>
      </div>
    </div>
  );
}
