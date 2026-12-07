/** @file subnetPlanner.test.js — Planner scenarios for the opt-in 1.4 artifact runner. @license MIT */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';

const route = '/subnet-calculator';
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const table = page => page.getByRole('table', { name: 'Leaf subnets' });
const map = page => page.getByRole('group', { name: 'Proportional subnet map' });
const profilePicker = page => page.getByLabel('Planning profile');
const note = page => page.getByLabel('Subnet note');
const revision = '2026-12-05.1';
const sizeLimit = 2 * 1024 * 1024;
const wideNote = '😀'.repeat(110)+'👨‍👩‍👧‍👦'+'中'.repeat(110)+'⸺'.repeat(45)+'⸻'.repeat(50)+'\t'+'final';
const testNote = ' \t=1+2, "quoted"\n<script>not markup</script> & data';

function fixture(root, profile = 'generic') {
  return { schemaVersion: 1, ruleRevision: revision, profile, root };
}

function tree(network, prefix, depth, leafNote = '') {
  return {
    network, prefix, note: depth ? '' : leafNote,
    children: depth ? [
      tree(network, prefix+1, depth-1, leafNote),
      tree(network+2**(31-prefix), prefix+1, depth-1, leafNote),
    ] : null,
  };
}

async function load(page, name, value) {
  const buffer = Buffer.isBuffer(value) ? value : Buffer.from(typeof value === 'string' ? value : JSON.stringify(value));
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), btn(page,'Load JSON').click()]);
  await chooser.setFiles({ name, mimeType:'application/json', buffer });
}

async function download(page, label, filename) {
  const [result] = await Promise.all([page.waitForEvent('download'), btn(page,label).click()]);
  assert.equal(result.suggestedFilename(), filename);
  assert.equal(await result.failure(), null);
  return readFile(await result.path(), 'utf8');
}

async function verifySvgBounds(page, svg, origin) {
  const svgPage = await page.context().newPage();
  const url = origin + '/qualification-subnet-plan.svg';
  const errors = [];
  svgPage.on('pageerror', error=>errors.push(error.message));
  try {
    await svgPage.route(url, route=>route.fulfill({ contentType:'image/svg+xml', body:svg }));
    await svgPage.goto(url);
    await svgPage.evaluate(()=>document.fonts.ready);
    const bounds = await svgPage.evaluate(()=>{
      const svg = document.documentElement;
      const lines = [...svg.querySelectorAll('text.note')];
      return {
        text: lines.map(line=>line.textContent).join(''),
        width: svg.viewBox.baseVal.width,
        right: Math.max(...lines.map(line=>{const box=line.getBBox();return box.x+box.width;})),
      };
    });
    assert(bounds.text.includes(wideNote.replaceAll('\t','    ')));
    assert(bounds.right < bounds.width - 10, 'Note text clips in a standalone SVG');
    assert.deepEqual(errors,[]);
    return { width:bounds.width, right:bounds.right };
  } finally { await svgPage.close(); }
}

async function localPlan(page) {
  await page.getByLabel('Network Address').fill('10.42.7.129');
  await page.getByLabel('/ Prefix', { exact:true }).fill('24');
  await btn(page,'Go').press('Enter');
  await page.getByText('Normalized to 10.42.7.0/24.', {exact:true}).waitFor();
}
async function loadOkay(page, name, value) {
  await load(page,name,value);
  await page.getByText('Loaded '+name+'.',{exact:true}).waitFor();
}

export async function qualifySubnetPlanner({ surface, run, visit }) {
  const optionalOutput = process.env.OPS_PLANNER_EVIDENCE;
  const evidence = optionalOutput ? resolve(optionalOutput) : null;
  if (evidence) await mkdir(evidence,{ recursive:true });
  const { edition, manifest } = surface;
  const visitPlanner = (name, operation, options) =>
    run(`${edition}: planner ${name}`, result => visit(surface, route, result, page => operation(page,result), null, options));

  await visitPlanner('profiles, transport, and rejected imports stay local', async (page,result) => {
    assert.equal(manifest.toolIds.filter(id=>id==='subnet-calculator').length,1);
    assert.equal(manifest.routePaths.filter(path=>path===route).length,1);
    assert.equal(manifest.toolIds.length,edition==='full'?26:25);
    assert.equal(manifest.toolIds.includes('dns-lookup'),edition==='full');
    await localPlan(page);
    const root = 'subnet-plan-10.42.7.0-24.';
    for (const [profile,capacity] of [['aws','251'],['azure','251'],['gcp','252'],['generic','254']]) {
      await profilePicker(page).selectOption(profile);
      await page.getByRole('region',{name:'Capacity'}).getByText(capacity,{exact:true}).waitFor();
    }
    await profilePicker(page).selectOption('aws');
    await btn(page,'Split').click();
    await note(page).fill(testNote);
    await btn(table(page),'10.42.7.128/25').click();
    await note(page).fill(wideNote);
    await btn(table(page),'10.42.7.0/25').click();
    const json = await download(page,'Save JSON',root+'json');
    const parsed = JSON.parse(json);
    assert.equal(parsed.profile,'aws');
    assert.equal(parsed.root.children[0].note,testNote);
    assert.equal(parsed.root.children[1].note,wideNote);
    const csv = await download(page,'Export CSV',root+'csv');
    assert(csv.includes('"\' \t=1+2, ""quoted""\n<script>not markup</script> & data"'));
    assert(csv.includes('"10.42.7.128/25","AWS","128","5","123"'));
    const svg = await download(page,'Export SVG',root+'svg');
    assert(svg.includes('&lt;script&gt;not markup&lt;/script&gt; &amp; data'));
    assert(!svg.includes('<script>'));
    assert(svg.includes('Rule revision '+revision));
    result.standaloneSvgBounds = await verifySvgBounds(page,svg,surface.url);
    assert.equal(await page.getByRole('heading',{name:'Subnet Calculator'}).count(),1);

    // Load the saved bytes after deliberately changing the current profile/note.
    await note(page).fill('discard only on successful load');
    await profilePicker(page).selectOption('gcp');
    await loadOkay(page,'round-trip.json',json);
    assert.equal(await profilePicker(page).inputValue(),'aws');
    assert(await btn(page,'Undo').isDisabled());
    const first = btn(table(page),'10.42.7.0/25');
    const second = btn(table(page),'10.42.7.128/25');
    assert.equal(await first.getAttribute('aria-pressed'),'true');
    assert.equal(await note(page).inputValue(),testNote);
    await btn(page,'Split').click();
    await second.click();
    await note(page).fill('Keep after failed import');
    const badChildren = structuredClone(parsed);
    badChildren.root.children[1].network = badChildren.root.children[0].network;
    const invalidUtf8 = Buffer.from(json);
    invalidUtf8[invalidUtf8.indexOf('not markup')] = 0xff;
    for (const [name, bad] of [
      ['malformed.json','{'],
      ['duplicate.json',badChildren],
      ['future.json',{...parsed,schemaVersion:999}],
      ['invalid-utf8.json',invalidUtf8],
      ['oversized.json',Buffer.alloc(sizeLimit+1,32)],
    ]) {
      await load(page,name,bad);
      await page.getByRole('alert').filter({hasText:'Could not load plan'}).waitFor();
      assert.equal(await second.getAttribute('aria-pressed'),'true');
      assert.equal(await note(page).inputValue(),'Keep after failed import');
      assert(await btn(page,'Undo').isEnabled());
    }
    await btn(page,'Undo').click();
    assert.equal(await note(page).inputValue(),testNote);
    page.once('dialog',dialog=>dialog.dismiss());
    await btn(page,'Join').click();
    await first.waitFor();
    page.once('dialog',dialog=>dialog.accept());
    await btn(page,'Join').click();
    await btn(table(page),'10.42.7.0/24').waitFor();
    await btn(page,'Undo').click();
    assert.equal(await note(page).inputValue(),testNote);
    await loadOkay(page,'cloud-invalid.json',fixture(tree(parsed.root.network,29,0,'Invalid but preserved'),'aws'));
    await page.getByText('Plan needs validation',{exact:true}).waitFor();
    for (const name of ['Export CSV','Export SVG','Print plan']) assert(await btn(page,name).isDisabled());
    const savedInvalid = JSON.parse(await download(page,'Save JSON','subnet-plan-10.42.7.0-29.json'));
    assert.equal(savedInvalid.root.note,'Invalid but preserved');
    assert.equal(savedInvalid.needsValidation,true);
    if (evidence) {
      await writeFile(join(evidence,edition+'-transport.svg'),svg);
      await writeFile(join(evidence,edition+'-transport.csv'),csv);
      await writeFile(join(evidence,edition+'-transport.json'),json);
    }
    await loadOkay(page,'cross-scope.json',fixture(tree(167772160,7,1),'azure'));
    await btn(page,'Split').click();
    await page.getByRole('alert').filter({hasText:'standard private IPv4'}).waitFor();
    assert.equal(await table(page).locator('tbody tr').count(),2);
    Object.assign(result,{profiles:4,invalidPlanPreserved:true,malformedAndOversizeAtomic:true,transportVerified:true});
  });

  await visitPlanner('1,024-leaf ceiling and multi-page print', async (page,result) => {
    const value = fixture(tree(167772160,16,10,''));
    const last = '10.0.255.192/26';
    await loadOkay(page,'ceiling.json',value);
    assert.equal(await table(page).locator('tbody tr').count(),1024);
    assert.equal(await map(page).getByRole('button').count(),1024);
    await btn(table(page),last).press('Enter');
    await note(page).fill('Last row is present');
    assert.equal(await btn(map(page),'Select '+last).getAttribute('aria-pressed'),'true');
    assert(await btn(page,'Split').isDisabled());
    const expanded = structuredClone(value);
    let leaf = expanded.root;
    while(leaf.children) leaf = leaf.children[0];
    Object.assign(leaf,tree(leaf.network,leaf.prefix,1));
    await load(page,'over-ceiling.json',expanded);
    await page.getByRole('alert').filter({hasText:/limit/}).waitFor();
    assert.equal(await note(page).inputValue(),'Last row is present');
    assert.equal(await table(page).locator('tbody tr').count(),1024);
    assert(await btn(page,'Print plan').isEnabled());
    await page.emulateMedia({ media:'print' });
    assert(await page.getByRole('heading',{name:'Subnet plan · 10.0.0.0/16'}).isVisible());
    assert(await table(page).getByText('Last row is present',{exact:true}).isVisible());
    assert(!await page.getByRole('navigation',{name:'Breadcrumb'}).isVisible());
    assert.equal(await table(page).evaluate(element=>getComputedStyle(element.closest('.subnet-print-ledger')).overflow),'visible');
    const pdf = await page.pdf({ format:'A4', margin:{ top:'12mm', right:'12mm', bottom:'12mm', left:'12mm' }, printBackground:true });
    assert(pdf.subarray(0,5).toString()==='%PDF-');
    assert([...pdf.toString('latin1').matchAll(/\/Type\s*\/Page\b/g)].length>1);
    if (evidence) await writeFile(join(evidence,edition+'-1024-leaves.pdf'),pdf);
    Object.assign(result,{leaves:1024,last,printBytes:pdf.byteLength,bounded:true});
  });

  for (const theme of ['light','ember','sea']) for (const width of [320,768,1440]) {
    await visitPlanner(`${theme} at ${width}px with keyboard focus`, async (page,result) => {
      assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
      const dimensions = await page.evaluate(()=>({ viewport:innerWidth, document:document.documentElement.scrollWidth }));
      assert.equal(dimensions.viewport,dimensions.document);
      await localPlan(page);
      await btn(page,'Split').press('Enter');
      const first = btn(map(page),'Select 10.42.7.0/25');
      const second = btn(map(page),'Select 10.42.7.128/25');
      await first.focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await btn(table(page),'10.42.7.128/25').getAttribute('aria-pressed'),'true');
      assert(await second.evaluate(el=>el===document.activeElement
        && el.matches(':focus-visible') && getComputedStyle(el).outlineStyle!=='none'));
      await btn(page,'Split').press('Enter');
      assert.equal(Number(await first.getAttribute('width')),2*Number(await btn(map(page),'Select 10.42.7.128/26').getAttribute('width')));
      if(width===320) {
        const scroller = page.getByRole('region',{name:'Scrollable subnet table'});
        assert(await scroller.evaluate(el=>el.scrollWidth>el.clientWidth));
        await scroller.focus();
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(()=>document.activeElement.scrollLeft>0);
      }
      // A /32 occupying 1 / 2^32 of the map remains selectable in the table.
      const tiny = tree(0,0,0);
      let node = tiny;
      for(let prefix=0;prefix<32;prefix++){
        Object.assign(node,tree(0,prefix,1));
        node=node.children[0];
      }
      await loadOkay(page,'tiny-leaf.json',fixture(tiny));
      const tinyButton = btn(table(page),'0.0.0.0/32');
      await tinyButton.press('Enter');
      assert.equal(await btn(map(page),'Select 0.0.0.0/32').getAttribute('aria-pressed'),'true');
      assert(Number(await btn(map(page),'Select 0.0.0.0/32').getAttribute('width')) < .000001);
      Object.assign(result,{theme,width,focus:true,tinyLeafReachable:true});
    },{ viewport:{ width, height:1000 },theme });
  }
}
