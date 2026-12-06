/** @file EditionUnavailable.jsx — Neutral local explanation for an excluded route. @license MIT */
import {Link} from 'react-router-dom';
export default function EditionUnavailable() {
  return <section className="space-y-4">
    <h1 className="text-2xl font-semibold text-text-primary">Unavailable in this edition</h1>
    <p className="text-text-secondary">This tool is not included in the airgap edition. This edition contains tools that process locally and work without an external connection.</p>
    <Link to="/" className="text-accent underline underline-offset-4">Browse available tools</Link>
  </section>;
}
