/** @file ToolLibraryHero.jsx — The tool library's headline, artwork and quick entry points. @license MIT */
import { ArrowDown, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ToolLibraryHero({ total, localCount, categoryCount, search }) {
  return <section className="library-hero" aria-labelledby="directory-title">
    <div className="library-hero-copy">
      <p className="workspace-kicker"><span aria-hidden="true" className="workspace-kicker-mark"/> OPS TOOLBOX</p>
      <h1 id="directory-title">The operator’s<br className="hero-break"/> <span>toolbox.</span></h1>
      <p className="library-intro">Plan networks, transform text, and handle the small jobs that keep systems running.</p>
      <div className="library-hero-actions">
        <button type="button" className="workspace-primary" onClick={search}>Browse tools <ArrowDown size={16} aria-hidden="true"/></button>
        <Link to="/about" className="workspace-quiet-link">About the toolbox <ArrowUpRight size={15} aria-hidden="true"/></Link>
      </div>
    </div>
    <div className="library-illustration" aria-hidden="true">
      <svg viewBox="0 0 374 224" fill="none">
        <path className="hero-dim" d="M29 48h64m188 0h64M29 184h71m174 0h71M58 26v30m258-30v30M58 176v27m258-27v27M187 12v185M20 113h334" strokeDasharray="4 5"/>
        <path className="hero-blueprint" d="m187 65 126 59-126 60-126-60 126-59Z"/>
        <path className="hero-blueprint" d="m187 82 145 68-145 68L42 150l145-68Z"/>
        <path className="hero-case-side" d="M87 85l100 46 100-46v62l-100 46-100-46V85Z"/>
        <path className="hero-case-top" d="m187 39 100 46-100 46-100-46 100-46Z"/>
        <path className="hero-case-lines" d="M87 111l100 46 100-46m-100 20v62m-82-100 82-38 82 38m-82-38v-8"/>
        <path className="hero-case-lines" strokeLinecap="round" strokeLinejoin="round" d="m155 77 32-15 32 15v12l-32-15-32 15V77Z"/>
        <path className="hero-latch" d="m129 121 14 6v15l-14-6v-15Zm102 6 14-6v15l-14 6v-15Z"/>
        <path className="hero-details" d="M43 80h23l14 9m208 59 15 8h28M44 69v22m-11-11h22m276 65v22m-11-11h22"/>
        <circle className="hero-point" cx="43" cy="80" r="3"/>
        <circle className="hero-point" cx="331" cy="156" r="3"/>
        <circle className="hero-point" cx="187" cy="218" r="3"/>
      </svg>
    </div>
    <div className="library-hero-meta" role="group" aria-label="Tool counts">
      <span><strong>{total}</strong> tools</span>
      <span><strong>{localCount}</strong> local-only</span>
      <span><strong>{categoryCount}</strong> categories</span>
      <span className="library-hero-privacy"><ShieldCheck size={16} aria-hidden="true"/> No account required</span>
    </div>
  </section>;
}
