/** @file SubnetCalculator.jsx — Local IPv4 subnet planning workspace. @license MIT */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ToolPanel, ToolWorkbench } from '../components/ToolWorkbench';
import { applyPlanAction, createPlan, inspectPlan, nodeId, PLAN_LIMITS } from '../lib/subnetPlan.js';
import { getProfile, PRIVATE_SCOPE_MESSAGE, RULE_REVISION, RULE_VERIFIED_DATE, SUBNET_PROFILES } from '../lib/subnetProfiles.js';
import { assertImportSize, exportPlanCSV, exportPlanJSON, exportPlanSVG, importPlanJSON } from '../lib/subnetExports.js';
import { uint32ToIp } from '../lib/subnet.js';
import SubnetMap from './subnet-planner/SubnetMap.jsx';
import './subnet-planner/print.css';

const count = new Intl.NumberFormat('en-US');
const fieldClass = 'block w-full min-w-0 rounded-md border border-border-subtle bg-surface-1 px-3 py-2 text-text-primary';
const actionClass = 'rounded-md border border-border bg-surface-1 px-3 py-2 text-sm font-medium text-text-primary hover:bg-surface-2 disabled:opacity-50';

const formats = {
  json: { serialize: exportPlanJSON, type: 'application/json' },
  csv: { serialize: exportPlanCSV, type: 'text/csv;charset=utf-8' },
  svg: { serialize: exportPlanSVG, type: 'image/svg+xml' },
};

function downloadPlan(plan, extension) {
  const { serialize, type } = formats[extension];
  let options;
  if (extension === 'svg' && typeof CanvasRenderingContext2D !== 'undefined') {
    const context = document.createElement('canvas').getContext('2d');
    if (context) {
      context.font = '14px monospace';
      options = { measureText: text => context.measureText(text).width };
    }
  }
  const url = URL.createObjectURL(new Blob([serialize(plan, options)], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `subnet-plan-${nodeId(plan.root).replace('/', '-')}.${extension}`;
  document.body.append(link);
  try { link.click(); }
  finally {
    link.remove();
    // Let the browser start consuming the Blob before releasing its URL.
    setTimeout(URL.revokeObjectURL.bind(URL), 0, url);
  }
}

function formatCount(value) { return value === null ? 'Not available' : count.format(value); }

function assignableRange(leaf, rule) {
  if (!leaf.valid) return 'Not available';
  const first = leaf.network + (leaf.reserved ? rule.firstReserved : 0);
  const last = leaf.network + leaf.total - 1 - (leaf.reserved ? rule.lastReserved : 0);
  return first === last ? uint32ToIp(first) : `${uint32ToIp(first)} – ${uint32ToIp(last)}`;
}

function ancestors(root, leaf) {
  const result = [];
  let node = root;
  while (node.children) {
    result.unshift(nodeId(node));
    node = node.children[leaf.network >= node.children[1].network ? 1 : 0];
  }
  return result;
}

function validationText(leaf, rule) {
  const reasons = [];
  if (leaf.errors.includes('prefix-size')) reasons.push(`${rule.label} allows /${rule.minPrefix} to /${rule.maxPrefix}.`);
  if (leaf.errors.includes('private-scope')) reasons.push(PRIVATE_SCOPE_MESSAGE);
  return reasons.join(' ');
}

export default function SubnetCalculator() {
  const id = useId();
  const [address, setAddress] = useState('10.0.0.0');
  const [prefix, setPrefix] = useState('16');
  const [plan, setPlan] = useState(() => createPlan('10.0.0.0/16'));
  const [inputError, setInputError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [joinTarget, setJoinTarget] = useState(null);
  const [fileStatus, setFileStatus] = useState(null);
  const fileInput = useRef(null);
  const activeLoad = useRef(null);
  useEffect(() => () => { activeLoad.current = null; }, []);

  const { root, profile } = plan;
  const rule = getProfile(profile);
  const summary = useMemo(() => inspectPlan({ root, profile }), [root, profile]);
  const selected = summary.leaves.find(leaf => leaf.id === plan.selection) ?? summary.leaves[0];
  const targets = ancestors(root, selected);
  const parent = targets.includes(joinTarget) ? joinTarget : targets[0];

  function cancelPendingLoad() {
    if (!activeLoad.current) return;
    activeLoad.current = null;
    setFileStatus({ text: 'Load canceled because the workspace changed. Choose the file again to load it.' });
  }

  async function loadFile(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    const operation = Symbol();
    activeLoad.current = operation;
    setFileStatus({ text: `Reading ${file.name}…` });
    try {
      assertImportSize(file.size);
      const bytes = await file.arrayBuffer();
      if (activeLoad.current !== operation) return;
      assertImportSize(bytes.byteLength);
      let text;
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
      catch { throw new Error('The plan file must contain valid UTF-8.'); }
      const result = importPlanJSON(text, plan);
      if (result.error) throw new Error(result.error);
      setPlan(result.state);
      setAddress(uint32ToIp(result.state.root.network));
      setPrefix(String(result.state.root.prefix));
      setInputError(null);
      setActionError(null);
      setJoinTarget(null);
      setFileStatus({ text: `Loaded ${file.name}.` });
    } catch (error) {
      if (activeLoad.current === operation) setFileStatus({ error: true, text: `Could not load plan. ${error.message}` });
    } finally {
      if (activeLoad.current === operation) activeLoad.current = null;
    }
  }

  function saveFile(extension) {
    if (extension !== 'json' && !summary.valid) return;
    try {
      downloadPlan(plan, extension);
      if (!activeLoad.current) setFileStatus({ text: `${extension.toUpperCase()} download started.` });
    } catch (error) {
      if (!activeLoad.current) setFileStatus({ error: true, text: `Could not save plan. ${error.message}` });
    }
  }

  function apply(action) {
    const result = applyPlanAction(plan, action);
    if (result.state !== plan) cancelPendingLoad();
    setActionError(result.error);
    setPlan(result.state);
    return result;
  }

  function select(subnet) {
    setJoinTarget(null);
    apply({ type: 'select', id: subnet });
  }

  function calculate(event) {
    event.preventDefault();
    const result = applyPlanAction(plan, { type: 'reset', cidr: `${address}/${prefix}` });
    setInputError(result.error);
    if (!result.error) {
      cancelPendingLoad();
      setPlan(result.state);
      setActionError(null);
      setJoinTarget(null);
    }
  }

  function join() {
    const action = { type: 'join', id: parent };
    const result = applyPlanAction(plan, action);
    if (result.requiresConfirmation) {
      if (window.confirm(`Join ${parent}? This will discard notes in its child subnets.`)) apply({ ...action, confirmed: true });
      return;
    }
    if (result.state !== plan) cancelPendingLoad();
    setActionError(result.error);
    setPlan(result.state);
  }

  return (
    <ToolWorkbench toolId="subnet-calculator" title="Subnet Calculator"
      description="Split IPv4 networks, compare cloud reservations and see how your address space is allocated.">
      <div className="workbench-grid subnet-screen-only">
        <ToolPanel title="Network">
          <form onSubmit={calculate} noValidate className="space-y-3">
            <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-end gap-2">
              <label htmlFor={id+'-address'} className="text-sm text-text-secondary">
                Network Address
                <input id={id+'-address'} value={address} onChange={event => { cancelPendingLoad(); setAddress(event.target.value); }}
                  placeholder="10.0.0.0" autoComplete="off" spellCheck={false}
                  className={fieldClass+' mt-1 font-mono'} />
              </label>
              <label htmlFor={id+'-prefix'} className="text-sm text-text-secondary">
                / Prefix
                <input id={id+'-prefix'} type="number" min="0" max="32" step="1" value={prefix}
                  onChange={event => { cancelPendingLoad(); setPrefix(event.target.value); }} className={fieldClass+' mt-1 font-mono'} />
              </label>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <label htmlFor={id+'-profile'} className="min-w-0 flex-1 text-sm text-text-secondary">
                Planning profile
                <select id={id+'-profile'} className={fieldClass+' mt-1'} value={profile}
                  onChange={event => apply({ type: 'profile', profile: event.target.value })}>
                  {Object.values(SUBNET_PROFILES).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
              </label>
              <button type="submit" className="rounded-md bg-accent px-4 py-2 font-medium text-on-fill hover:bg-accent-hover">Go</button>
              <button type="button" onClick={() => apply({type:'undo'})} disabled={!plan.undo} className={actionClass}>Undo</button>
            </div>
          </form>
          {inputError && <p role="alert" className="text-sm text-status-error">{inputError}</p>}
          {plan.normalized && <p role="status" className="text-sm text-text-secondary">Normalized to {nodeId(root)}.</p>}
          <p className="text-xs text-text-secondary">Cloud profiles use standard private IPv4 ranges. Rules are bundled and require no connection.</p>
        </ToolPanel>
        <ToolPanel title="Capacity" kind="result">
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] gap-2">
            {[['Total addresses',summary.total],['Reserved',summary.reserved],['Assignable',summary.assignable]].map(([label,value]) =>
              <div key={label} className="min-w-0 rounded-md border border-border-subtle bg-surface-1 p-3">
                <dt className="text-xs text-text-secondary">{label}</dt>
                <dd className="mt-1 break-words font-mono font-semibold text-text-primary">{formatCount(value)}</dd>
              </div>)}
          </dl>
          <p className="text-sm text-text-secondary">{rule.label} · {summary.leafCount.toLocaleString('en-US')} of {count.format(PLAN_LIMITS.leaves)} subnets</p>
          {!summary.valid && <p role="status" className="font-medium text-status-warning">Plan needs validation</p>}
          <p className="text-xs text-text-secondary">Rules {RULE_REVISION} · verified {RULE_VERIFIED_DATE}. Capacity only, not actual utilization or a deployment check.</p>
        </ToolPanel>
      </div>

      <div className="subnet-screen-only" role="group" aria-label="Plan file and export actions">
        <div className="flex flex-wrap gap-2">
          <input ref={fileInput} type="file" accept=".json,application/json" hidden aria-label="Plan JSON file" onChange={loadFile} />
          <button type="button" className={actionClass} onClick={() => fileInput.current?.click()}>Load JSON</button>
          <button type="button" className={actionClass} onClick={() => saveFile('json')}>Save JSON</button>
          <button type="button" className={actionClass} disabled={!summary.valid} onClick={() => saveFile('csv')}>Export CSV</button>
          <button type="button" className={actionClass} disabled={!summary.valid} onClick={() => saveFile('svg')}>Export SVG</button>
          <button type="button" className={actionClass} disabled={!summary.valid} onClick={() => { if (summary.valid) window.print(); }}>Print plan</button>
        </div>
        <p className="mt-2 text-xs text-text-secondary">JSON keeps the full plan, including notes. Load a saved plan up to 2 MiB.</p>
        {!summary.valid && <p className="mt-1 text-sm text-text-secondary">Repair invalid subnets before exporting or printing. You can still save the plan as JSON.</p>}
        {fileStatus && <p role={fileStatus.error ? 'alert' : 'status'}
          className={`mt-2 break-words text-sm ${fileStatus.error ? 'text-status-error' : 'text-text-secondary'}`}>{fileStatus.text}</p>}
      </div>
      <div className="subnet-print-only subnet-print-heading" data-print-valid={summary.valid}>
        <h1>Subnet plan · {nodeId(root)}</h1>
        <p>{rule.label} · Rules {RULE_REVISION} · Verified {RULE_VERIFIED_DATE}</p>
        {summary.valid
          ? <p>Total {formatCount(summary.total)} · Reserved {formatCount(summary.reserved)} · Assignable {formatCount(summary.assignable)}</p>
          : <p>Plan needs validation. Repair invalid subnets before printing.</p>}
        <p>Capacity planning only, not actual utilization or a deployment check.</p>
      </div>
      <div className="subnet-print-results">
        <ToolPanel title="Address map" kind="result">
          <SubnetMap leaves={summary.leaves} total={summary.total} selected={selected.id} onSelect={select} />
        </ToolPanel>

        <ToolPanel title="Subnet plan" kind="result">
          <div className="subnet-screen-only flex flex-wrap items-end gap-2">
            <div className="min-w-[min(100%,12rem)] flex-1">
              <p className="mb-1 text-sm font-medium text-text-primary break-words">Selected <span className="font-mono">{selected.id}</span></p>
              <p className="mb-2 text-xs text-text-secondary">Assignable IPs <span className="font-mono">{assignableRange(selected, rule)}</span></p>
              <label htmlFor={id+'-note'} className="text-sm text-text-secondary">
                Subnet note
                <textarea id={id+'-note'} rows="2" className={fieldClass+' mt-1'} value={selected.note}
                  onChange={event => apply({ type: 'note', id: selected.id, note: event.target.value })} />
              </label>
            </div>
            <button type="button" className={actionClass} disabled={selected.prefix === 32 || summary.leafCount === PLAN_LIMITS.leaves}
              onClick={() => apply({ type: 'split', id: selected.id })}>Split</button>
            {parent && <>
              <label htmlFor={id+'-join'} className="text-sm text-text-secondary">
                Join back to
                <select id={id+'-join'} className={fieldClass+' mt-1 font-mono'} value={parent}
                  onChange={event => setJoinTarget(event.target.value)}>
                  {targets.map(target => <option key={target}>{target}</option>)}
                </select>
              </label>
              <button type="button" className={actionClass} onClick={join}>Join</button>
            </>}
          </div>
          {actionError && <p role="alert" className="subnet-screen-only text-sm text-status-error">{actionError}</p>}
          <div tabIndex={0} role="region" aria-label="Scrollable subnet table" className="subnet-print-ledger overflow-x-auto rounded-md border border-border-subtle">
            <table className="w-full min-w-[47rem] border-collapse text-left text-sm">
              <caption className="sr-only">Leaf subnets</caption>
              <thead className="bg-surface-1 text-text-secondary">
                <tr>{['Subnet','Address range','Total','Reserved','Assignable','Note and status'].map(label =>
                  <th key={label} scope="col" className="px-3 py-2 font-medium">{label}</th>)}</tr>
              </thead>
              <tbody>
                {summary.leaves.map(leaf => (
                  <tr key={leaf.id} className={`border-t border-border-subtle ${leaf.id === selected.id ? 'bg-surface-1' : ''}`}>
                    <th scope="row" className="px-3 py-2 font-mono">
                      <span className="subnet-print-only">{leaf.id}</span>
                      <button type="button" aria-pressed={leaf.id === selected.id}
                        className="subnet-screen-only whitespace-nowrap rounded px-1 text-accent underline-offset-2 hover:underline"
                        onClick={() => select(leaf.id)}>{leaf.id}</button>
                    </th>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-text-secondary">
                      {uint32ToIp(leaf.network)} – {uint32ToIp(leaf.network + leaf.total - 1)}
                    </td>
                    <td className="px-3 py-2 font-mono">{formatCount(leaf.total)}</td>
                    <td className="px-3 py-2 font-mono">{formatCount(leaf.reserved)}</td>
                    <td className="px-3 py-2 font-mono">{formatCount(leaf.assignable)}</td>
                    <td className="max-w-xs px-3 py-2 text-xs">
                      {!leaf.valid && <div className="font-medium text-status-warning">{validationText(leaf,rule)}</div>}
                      {leaf.note ? <span className="whitespace-pre-wrap break-words">{leaf.note}</span> : leaf.valid ? '—' : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ToolPanel>
      </div>
    </ToolWorkbench>
  );
}
