import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CDPClient } from '../cdp.js';
import { arcClickExpression, arcFillExpression, arcKeyExpression } from '../arc-dom.js';

const directory = process.env.AGENTS_HOME!;
const LOG = `<script>
window.log = [];
for (const t of ['pointerdown', 'mousedown', 'click', 'input', 'submit', 'keydown', 'close'])
  document.addEventListener(t, (e) => log.push(t + (e.isTrusted ? '+' : '-')), true);
</script>`;
const PAGES: Record<string, string> = {
  strict: `<input id="f"><script>f.addEventListener('input', (e) => { if (!e.isTrusted) f.value = ''; });</script>`,
  plain: `<input id="f" value="ab">`,
  maxlength: `<input id="f" maxlength="3">`,
  mask: `<input id="f"><script>f.addEventListener('input', () => { const d = f.value.replace(/\\D/g, ''); f.value = '(' + d.slice(0, 3) + ') ' + d.slice(3); });</script>`,
  email: `<input id="f" type="email" value="a@b.c">`,
  editor: `<div id="f" contenteditable="true"><p>old</p></div>`,
  radix: `<button id="f">Menu</button><div id="menu" hidden>open</div><script>f.addEventListener('pointerdown', () => { menu.hidden = false; });</script>`,
  typeButton: `<form id="form"><input id="t"><button id="f" type="button" onclick="this.dataset.clicked = 1">B</button></form>`,
  implicit: `<form id="form"><input id="f"></form>`,
  defaultButton: `<form id="form"><input id="f"><input id="g"><button id="s">Go</button></form>`,
  disabledButton: `<form id="form"><input id="f"><input id="g"><button id="s" disabled>Go</button></form>`,
  composer: `<div id="f" contenteditable="true">hi</div><script>f.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); f.dataset.sent = 1; } });</script>`,
  textarea: `<textarea id="f">a</textarea>`,
  nothing: `<div id="f" tabindex="0">x</div>`,
  tabs: `<input id="a"><input id="h" type="hidden"><button id="x" style="display:none">x</button><a id="b" href="#">b</a><input id="d" disabled><div id="z" tabindex="-1">z</div>`,
  tabMore: `<input id="a"><div id="m" tabindex="-1">m</div><iframe></iframe><fieldset disabled><input id="fd"></fieldset><input type="radio" name="r" id="r1"><input type="radio" name="r" id="r2" checked><input type="radio" name="r" id="r3"><button id="c">c</button>`,
  tabShadow: `<div id="host"></div><input id="after"><script>host.attachShadow({ mode: 'open' }).innerHTML = '<input id="in">';</script>`,
  popover: `<div id="p" popover>pop</div><script>p.showPopover();</script>`,
  tabTrap: `<input id="a"><input id="b"><script>a.addEventListener('keydown', (e) => { if (e.key === 'Tab') e.preventDefault(); });</script>`,
  modal: `<dialog id="d"><input id="f"></dialog><script>d.showModal();</script>`,
  shadow: `<div id="host"></div><script>const r = host.attachShadow({ mode: 'open' }); r.innerHTML = '<form><input id="f"><button>Go</button></form>'; r.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); host.dataset.submitted = 1; });</script>`,
};
const pageUrl = (page: string) => `data:text/html,${encodeURIComponent(`<!doctype html>${LOG}${PAGES[page]}
<script>document.addEventListener('submit', (e) => e.preventDefault());</script>`)}`;
const browser = Bun.spawn([
  process.argv[2]!, '--headless', '--remote-debugging-port=0', `--user-data-dir=${join(directory, 'chrome')}`, 'about:blank',
], { stdout: 'ignore', stderr: 'ignore' });
const cdp = new CDPClient();
const deadline = setTimeout(() => { browser.kill(); process.exit(2); }, 40_000);

try {
  let address = '';
  for (let attempt = 0; attempt < 100 && !address; attempt++) {
    try {
      const [port, endpoint] = (await readFile(join(directory, 'chrome/DevToolsActivePort'), 'utf8')).trim().split('\n');
      address = `ws://127.0.0.1:${port}${endpoint}`;
    } catch { await Bun.sleep(50); }
  }
  assert.ok(address, 'Chromium must expose its CDP endpoint');
  await cdp.connect(address);
  let sessionId = '';
  const evaluate = async (expression: string): Promise<unknown> => {
    const reply = await cdp.send('Runtime.evaluate', { expression, returnByValue: true }, sessionId) as
      { result: { value?: unknown }; exceptionDetails?: { exception?: { description?: string } } };
    if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description ?? 'evaluation failed');
    return reply.result.value;
  };
  const open = async (page: string, setup = '') => {
    const { targetId } = await cdp.send('Target.createTarget', { url: pageUrl(page) }) as { targetId: string };
    ({ sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true }) as { sessionId: string });
    for (let attempt = 0; attempt < 100 && (await evaluate("location.protocol + document.readyState").catch(() => '')) !== 'data:complete'; attempt++) await Bun.sleep(20);
    assert.equal(await evaluate('typeof log'), 'object', `${page} must load`);
    if (setup) await evaluate(setup);
    await evaluate('log.length = 0');
  };
  const state = (expression: string) => evaluate(`JSON.stringify([${expression}, log.join(' ')])`);

  await open('strict');
  await evaluate(arcFillExpression('#f', 'hello', true));
  assert.equal(await state('f.value'), JSON.stringify(['hello', 'input+']), 'a field that accepts only trusted input takes the text');
  await open('plain');
  await evaluate(arcFillExpression('#f', 'cd', false));
  assert.equal(await state('f.value'), JSON.stringify(['abcd', 'input+']), 'append keeps the value');
  await open('maxlength');
  await evaluate(arcFillExpression('#f', 'abcdef', true));
  assert.equal(await state('f.value'), JSON.stringify(['abc', 'input+']), 'maxlength holds');
  await open('mask');
  await evaluate(arcFillExpression('#f', '123456', true));
  assert.equal(await state('f.value'), JSON.stringify(['(123) 456', 'input+']), 'the page keeps its own formatting and sees one trusted input');
  await open('email');
  await evaluate(arcFillExpression('#f', 'x', false));
  assert.equal(await state('f.value'), JSON.stringify(['a@b.cx', 'input-']), 'an email field without a caret API appends through the setter');
  await open('editor');
  await evaluate(arcFillExpression('#f', 'a\nb', true));
  assert.equal(await evaluate('JSON.stringify([...f.children].map((p) => p.localName + ":" + p.textContent))'), '["p:a","p:b"]', 'a multi-line insert becomes the editor\'s own paragraphs');
  await open('plain');
  await evaluate(arcFillExpression('#f', '', false));
  assert.equal(await state('f.value'), JSON.stringify(['ab', '']), 'appending nothing edits nothing');

  await open('radix');
  await evaluate(arcClickExpression('#f'));
  assert.equal(await state('menu.hidden'), JSON.stringify([false, 'pointerdown- mousedown- click-']), 'a pointerdown widget opens');

  const enter = async (page: string, focus: string, check: string) => {
    await open(page, `${focus}.focus()`);
    return [await evaluate(arcKeyExpression('Enter')), JSON.parse(await state(check) as string)];
  };
  assert.deepEqual(await enter('typeButton', 'f', 'f.dataset.clicked'), ['pressed', ['1', 'keydown- click-']], 'Enter clicks a type=button button');
  assert.deepEqual(await enter('implicit', 'f', 'null'), ['pressed', [null, 'keydown- submit+']], 'a lone field submits its form');
  assert.deepEqual(await enter('defaultButton', 'f', 'null'), ['pressed', [null, 'keydown- submit+']], 'a field submits through the default button');
  assert.deepEqual(await enter('disabledButton', 'f', 'null'), ['unhandled', [null, 'keydown-']], 'a disabled default button submits nothing');
  assert.deepEqual(await enter('composer', 'f', 'f.dataset.sent + f.innerHTML'), ['pressed', ['1hi', 'keydown-']], 'a composer that sends on keydown gets no line break');
  assert.deepEqual(await enter('textarea', '(f.setSelectionRange(1, 1), f)', 'f.value'), ['pressed', ['a\n', 'keydown- input+']], 'a textarea gets a line break');
  assert.deepEqual(await enter('nothing', 'document.activeElement.blur(), document.body', 'null'), ['unhandled', [null, '']], 'Enter with nothing focused sends nothing');
  assert.deepEqual(await enter('nothing', 'f', 'null'), ['unhandled', [null, 'keydown-']], 'nothing to act on is reported');
  assert.deepEqual(await enter('shadow', "host.shadowRoot.querySelector('input')", 'host.dataset.submitted'), ['pressed', ['1', 'keydown-']], 'focus inside a shadow root is followed');
  const press = async (page: string, key: 'Tab' | 'Escape', focus: string, check: string) => {
    await open(page, focus ? `${focus}.focus()` : '');
    const result = await evaluate(arcKeyExpression(key));
    await Bun.sleep(50);
    return [result, JSON.parse(await state(check) as string)];
  };
  assert.deepEqual(await press('tabs', 'Tab', 'a', 'document.activeElement.id'), ['pressed', ['b', 'keydown-']], 'Tab skips hidden, invisible, disabled and tabindex=-1 elements');
  assert.deepEqual(await press('tabs', 'Tab', '', 'document.activeElement.id'), ['pressed', ['a', 'keydown-']], 'Tab with nothing focused goes to the first field');
  assert.deepEqual(await press('tabs', 'Tab', 'b', 'document.activeElement.id'), ['unhandled', ['b', 'keydown-']], 'Tab past the last element is reported');
  assert.deepEqual(await press('tabTrap', 'Tab', 'a', 'document.activeElement.id'), ['pressed', ['a', 'keydown-']], 'a page that handles Tab itself keeps focus');
  assert.deepEqual(await press('tabMore', 'Tab', 'm', 'document.activeElement.id'), ['pressed', ['r2', 'keydown-']], 'Tab from a tabindex=-1 element continues after it, past iframes, disabled fieldsets and unchecked radios');
  assert.deepEqual(await press('tabMore', 'Tab', 'r2', 'document.activeElement.id'), ['pressed', ['c', 'keydown-']], 'Tab visits one radio per group');
  assert.deepEqual(await press('tabShadow', 'Tab', "host.shadowRoot.getElementById('in')", 'document.activeElement.id'), ['unhandled', ['host', 'keydown-']], 'Tab from inside a shadow root is reported, not wrapped to the start');
  assert.deepEqual(await press('tabMore', 'Tab', 'frames[0]', 'document.activeElement.tagName'), ['unhandled', ['IFRAME', '']], 'Tab from focus inside an iframe is reported, not wrapped to the start');
  assert.deepEqual(await press('popover', 'Escape', '', 'p.matches(":popover-open")'), ['pressed', [false, 'keydown-']], 'Escape hides an open popover');
  assert.deepEqual(await press('modal', 'Escape', 'f', 'd.open'), ['pressed', [false, 'keydown- close+']], 'Escape closes a modal dialog');
  process.stdout.write('arc page expressions: ok\n');
} finally {
  clearTimeout(deadline);
  cdp.close();
  browser.kill();
}
