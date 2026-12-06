/** @file SubnetMap.jsx — Keyboard-selectable IPv4 address-space map. @license MIT */
import { useId } from 'react';
import { uint32ToIp } from '../../lib/subnet.js';

const MAP_WIDTH = 1024;

export default function SubnetMap({ leaves, total, selected, onSelect }) {
  const id = useId().replaceAll(':', '');
  const activeIndex = Math.max(0, leaves.findIndex(leaf => leaf.id === selected));
  const first = leaves[0].network;
  const end = first + total - 1;

  function onKeyDown(event, index) {
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = Math.max(0, index - 1); break;
      case 'ArrowRight': next = Math.min(leaves.length - 1, index + 1); break;
      case 'Home': next = 0; break;
      case 'End': next = leaves.length - 1; break;
      case 'Enter':
      case ' ': next = index; break;
      default: return;
    }
    event.preventDefault();
    onSelect(leaves[next].id);
    event.currentTarget.ownerSVGElement.querySelector(`[data-leaf-index="${next}"]`)?.focus();
  }

  return (
    <figure className="space-y-2">
      <svg role="group" aria-label="Proportional subnet map" aria-describedby={id+'-help'}
        viewBox={`0 0 ${MAP_WIDTH} 48`} preserveAspectRatio="none"
        className="block h-12 w-full rounded-md border border-border-subtle bg-surface-1">
        <defs>
          <pattern id={id+'-stripe'} width="14" height="10" patternUnits="userSpaceOnUse">
            <path d="M-2 2L2 -2M0 10L10 0M8 12L16 4" className="stroke-border" strokeWidth="1" />
          </pattern>
        </defs>
        {leaves.map((leaf, index) => {
          const x = (leaf.network - first) / total * MAP_WIDTH;
          const width = leaf.total / total * MAP_WIDTH;
          const pressed = selected === leaf.id;
          return (
            <g key={leaf.id}>
              <rect role="button" aria-label={'Select '+leaf.id} aria-pressed={pressed}
                aria-description={leaf.valid ? undefined : 'Needs validation'}
                data-leaf-index={index} data-alternate={index % 2 !== 0} tabIndex={index === activeIndex ? 0 : -1}
                x={x} y="0" width={width} height="48"
                className={`cursor-pointer ${pressed ? 'fill-accent' : index % 2 ? 'fill-surface-3' : 'fill-accent-muted'}`}
                onClick={() => onSelect(leaf.id)} onKeyDown={event => onKeyDown(event, index)}>
                <title>{leaf.id}{leaf.valid ? '' : ' · Needs validation'}</title>
              </rect>
              {(index % 2 !== 0 || !leaf.valid) && <rect aria-hidden="true" pointerEvents="none"
                x={x} y="0" width={width} height="48" fill={`url(#${id}-stripe)`} />}
              {pressed && <path aria-hidden="true" pointerEvents="none"
                d={`M${x} 43h${width}`} className="subnet-screen-only stroke-text-primary" strokeWidth="3" vectorEffect="non-scaling-stroke" />}
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap justify-between gap-x-3 font-mono text-xs text-text-secondary" aria-hidden="true">
        <span>{uint32ToIp(first)}</span><span>{uint32ToIp(end)}</span>
      </div>
      <figcaption id={id+'-help'} className="text-sm text-text-secondary">
        <span className="subnet-screen-only">Width shows address count. Use the arrow keys to move between blocks. The table can select even the smallest subnet.</span>
        <span className="subnet-print-only">Legend: solid and hatched blocks alternate in address order. Width shows address count.</span>
      </figcaption>
    </figure>
  );
}
