import { truncate } from '@phnx-labs/tui';
import type { RefNode, RefOpts } from './refs.js';

interface ArcDomRefResult {
  role: string;
  name: string;
  attrs: string[];
  selector: string;
  editor?: string;
}

const INTERACTIVE_SELECTOR = [
  'a[href]', 'button', 'input', 'select', 'textarea', '[contenteditable="true"]',
  '[role="button"]', '[role="link"]', '[role="textbox"]', '[role="checkbox"]',
  '[role="radio"]', '[role="combobox"]', '[role="listbox"]', '[role="option"]',
  '[role="menuitem"]', '[role="tab"]', '[role="slider"]', '[role="spinbutton"]',
  '[role="searchbox"]', '[role="switch"]', '[role="treeitem"]',
].join(',');

/** Build one synchronous expression that reads DOM-backed refs from native Arc. */
export function arcRefsExpression(opts: RefOpts = {}): string {
  const interactive = opts.interactive ?? true;
  const limit = opts.limit ?? 500;
  return `(() => {
    const selectorFor = (el) => {
      if (el.id) return '#' + CSS.escape(el.id);
      const parts = [];
      for (let node = el; node && node.nodeType === 1 && node !== document.documentElement; node = node.parentElement) {
        let part = node.localName;
        if (!part) return '';
        const siblings = node.parentElement ? Array.from(node.parentElement.children).filter((s) => s.localName === node.localName) : [];
        if (siblings.length > 1) part += ':nth-of-type(' + (siblings.indexOf(node) + 1) + ')';
        parts.unshift(part);
      }
      return parts.join(' > ');
    };
    const roleFor = (el) => {
      const explicit = el.getAttribute('role');
      if (explicit) return explicit.toLowerCase();
      if (el.matches('button')) return 'button';
      if (el.matches('a[href]')) return 'link';
      if (el.matches('textarea,[contenteditable="true"]')) return 'textbox';
      if (el.matches('select')) return 'combobox';
      if (el.matches('input')) {
        const type = (el.getAttribute('type') || 'text').toLowerCase();
        if (type === 'checkbox') return 'checkbox';
        if (type === 'radio') return 'radio';
        if (type === 'range') return 'slider';
        if (type === 'number') return 'spinbutton';
        return 'textbox';
      }
      return el.localName || 'generic';
    };
    const nameFor = (el) => el.getAttribute('aria-label') || el.getAttribute('title') ||
      (el.labels && el.labels[0] && el.labels[0].innerText) || el.innerText || el.value || el.getAttribute('placeholder') || '';
    const attrsFor = (el) => ['disabled','checked','selected','expanded','required','readonly','invalid']
      .filter((name) => el[name] === true || el.getAttribute('aria-' + name) === 'true');
    const editorFor = (el) => {
      for (let node = el, i = 0; node && i < 6; node = node.parentElement, i++) {
        if (node.hasAttribute('data-lexical-editor')) return 'lexical';
        if (node.classList.contains('ProseMirror')) return 'prosemirror';
        if (node.hasAttribute('data-slate-editor')) return 'slate';
        if (Array.from(node.classList).some((c) => /^DraftEditor-/.test(c))) return 'draft';
        if (node.classList.contains('ql-editor')) return 'quill';
        if (node.classList.contains('ck-editor__editable')) return 'ckeditor5';
        if (node.tagName === 'TRIX-EDITOR') return 'trix';
      }
      return undefined;
    };
    const source = ${interactive ? `document.querySelectorAll(${JSON.stringify(INTERACTIVE_SELECTOR)})` : `document.querySelectorAll('body *')`};
    const rows = [];
    for (const el of source) {
      if (rows.length >= ${JSON.stringify(limit)}) break;
      const selector = selectorFor(el);
      if (!selector) continue;
      const row = { role: roleFor(el), name: String(nameFor(el)).trim(), attrs: attrsFor(el), selector };
      const editor = editorFor(el);
      if (editor) row.editor = editor;
      rows.push(row);
    }
    return JSON.stringify(rows);
  })()`;
}

export function parseArcRefsResult(
  value: unknown,
  opts: RefOpts = {},
): { refs: string; nodeMap: Map<number, RefNode>; opts: { interactive: boolean; limit: number } } {
  const parsed = typeof value === 'string' ? JSON.parse(value) : value;
  if (!Array.isArray(parsed)) throw new Error('Arc returned an invalid DOM ref listing.');
  const nodeMap = new Map<number, RefNode>();
  const lines: string[] = [];
  const compact = opts.compact ?? false;
  parsed.forEach((raw, index) => {
    const row = raw as Partial<ArcDomRefResult>;
    if (typeof row.role !== 'string' || typeof row.name !== 'string' ||
        typeof row.selector !== 'string' || !Array.isArray(row.attrs) ||
        !row.attrs.every((attr) => typeof attr === 'string')) {
      throw new Error('Arc returned an invalid DOM ref entry.');
    }
    const ref = index + 1;
    const node: RefNode = { ref, role: row.role, name: row.name, attrs: row.attrs, selector: row.selector };
    if (typeof row.editor === 'string') node.editor = row.editor;
    nodeMap.set(ref, node);
    const name = row.name ? ` "${truncate(row.name, 50)}"` : '';
    const attrs = row.attrs.length ? ` [${row.attrs.join('] [')}]` : '';
    const editor = row.editor ? ` [editor=${row.editor}]` : '';
    lines.push(`${compact ? '' : '- '}${row.role}${name} [ref=${ref}]${attrs}${editor}`);
  });
  return { refs: lines.join('\n'), nodeMap, opts: { interactive: opts.interactive ?? true, limit: opts.limit ?? 500 } };
}

export function arcClickExpression(selector: string): string {
  return `(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('DOM ref is missing');
    const r = el.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, composed: true, view: window, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true };
    el.dispatchEvent(new PointerEvent('pointerover', o));
    el.dispatchEvent(new MouseEvent('mouseover', o));
    el.dispatchEvent(new PointerEvent('pointerdown', o));
    el.dispatchEvent(new MouseEvent('mousedown', o));
    if (typeof el.focus === 'function') el.focus({ preventScroll: true });
    o.buttons = 0;
    el.dispatchEvent(new PointerEvent('pointerup', o));
    el.dispatchEvent(new MouseEvent('mouseup', o));
    el.click();
    return true;
  })()`;
}

export function arcFillExpression(selector: string, text: string, clear = true): string {
  return `(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('DOM ref is missing');
    const next = ${JSON.stringify(text)};
    const isField = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
    if (!isField && !el.isContentEditable) throw new Error('DOM ref is not editable');
    if (next === '' && ${clear ? 'false' : 'true'}) return true;
    el.focus({ preventScroll: true });
    let placed = true;
    if (isField) {
      if (${clear ? 'true' : 'false'}) el.select();
      else if (el.selectionStart === null) placed = false;
      else el.setSelectionRange(el.value.length, el.value.length);
    } else {
      const range = document.createRange();
      range.selectNodeContents(el);
      ${clear ? '' : 'range.collapse(false);'}
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
    if (placed && document.execCommand(next === '' ? 'delete' : 'insertText', false, next)) return true;
    const want = ${clear ? 'next' : '(isField ? el.value : (el.textContent || \'\')) + next'};
    if (isField) {
      const proto = el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, want);
    } else {
      el.textContent = want;
    }
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: next }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`;
}

/**
 * Choose an option of a native `<select>` by its value or visible label, then
 * fire input and change like a user's pick. Runs with the select as `this`.
 */
export const SELECT_OPTION_FN = `function(want) {
  if (!(this instanceof HTMLSelectElement)) throw new Error('Ref is not a <select>; click it and pick from the list instead');
  const options = Array.from(this.options);
  const label = (o) => o.text.trim();
  const o = options.find((o) => o.value === want || label(o) === want)
    || options.find((o) => label(o).toLowerCase() === String(want).toLowerCase());
  if (!o) throw new Error('No option "' + want + '". Options: ' + options.map(label).join(', '));
  this.value = o.value;
  this.dispatchEvent(new Event('input', { bubbles: true }));
  this.dispatchEvent(new Event('change', { bubbles: true }));
  return label(o);
}`;

export function arcSelectExpression(selector: string, option: string): string {
  return `(${SELECT_OPTION_FN}).call(document.querySelector(${JSON.stringify(selector)}), ${JSON.stringify(option)})`;
}

export const ARC_KEYS = ['Enter', 'Tab', 'Escape'] as const;
export type ArcKey = (typeof ARC_KEYS)[number];

const ARC_KEY_EVENTS: Record<ArcKey, { key: string; code: string; keyCode: number }> = {
  Enter: { key: 'Enter', code: 'Enter', keyCode: 13 },
  Tab: { key: 'Tab', code: 'Tab', keyCode: 9 },
  Escape: { key: 'Escape', code: 'Escape', keyCode: 27 },
};

const ARC_KEY_DEFAULTS: Record<ArcKey, string> = {
  Enter: `
    const textLike = (f) => f instanceof HTMLInputElement && /^(text|search|email|url|tel|password|number|date|datetime-local|month|week|time)$/.test(f.type);
    if (!el) return false;
    if (el instanceof HTMLTextAreaElement || el.isContentEditable) return el.ownerDocument.execCommand('insertLineBreak');
    if (el.matches('button, input[type=submit], input[type=reset], input[type=button], input[type=image], a[href], summary')) { el.click(); return true; }
    if (textLike(el) && el.form) {
      const submit = el.form.querySelector('button:not([type]), button[type=submit], input[type=submit], input[type=image]');
      if (submit) { if (submit.disabled) return false; el.form.requestSubmit(submit); return true; }
      if (Array.from(el.form.elements).filter(textLike).length === 1) { el.form.requestSubmit(); return true; }
    }
    return false;`,
  Tab: `
    if (inFrame || (el && el.getRootNode() !== document)) return false;
    const all = Array.from(document.querySelectorAll('a[href], area[href], button, input, select, textarea, summary, [tabindex], [contenteditable=""], [contenteditable=true], [contenteditable=plaintext-only]'))
      .filter((n) => n.tabIndex >= 0 && !n.matches(':disabled') && !(n instanceof HTMLInputElement && n.type === 'hidden') && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden' && !n.closest('[inert]'))
      .filter((n) => !(n instanceof HTMLInputElement && n.type === 'radio' && n.name && !n.checked && (n.form || document).querySelector('input[type=radio][name="' + CSS.escape(n.name) + '"]:checked')));
    const order = [...all.filter((n) => n.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex), ...all.filter((n) => n.tabIndex === 0)];
    const at = el ? order.indexOf(el) : -1;
    const next = at >= 0 ? order[at + 1] : el ? order.find((n) => n.tabIndex === 0 && el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) : order[0];
    if (!next) return false;
    next.focus();
    return true;`,
  Escape: `
    const popover = Array.from(document.querySelectorAll('[popover=""]:popover-open, [popover=auto]:popover-open')).pop();
    if (popover) { popover.hidePopover(); return true; }
    const dialog = Array.from(document.querySelectorAll('dialog[open]')).filter((d) => d.matches(':modal')).pop();
    if (dialog && dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
    return true;`,
};

export function arcKeyExpression(name: ArcKey): string {
  const key = { ...ARC_KEY_EVENTS[name], which: ARC_KEY_EVENTS[name].keyCode, bubbles: true, cancelable: true, composed: true };
  return `(() => {
  let el = document.activeElement;
  for (;;) {
    let inner = null;
    try { inner = (el && el.shadowRoot && el.shadowRoot.activeElement) || (el && el.contentDocument && el.contentDocument.activeElement) || null; } catch {}
    if (!inner) break;
    el = inner;
  }
  const focused = el;
  const inFrame = !!el && el.ownerDocument !== document;
  if (el === el?.ownerDocument.body) el = null;
  ${name === 'Enter' ? "if (!el) return 'unhandled';" : ''}
  const key = ${JSON.stringify(key)};
  const target = focused || document.body;
  const cancelled = !target.dispatchEvent(new KeyboardEvent('keydown', key)) || ${name === 'Enter' ? "!target.dispatchEvent(new KeyboardEvent('keypress', key))" : 'false'};
  const acted = cancelled || (() => {${ARC_KEY_DEFAULTS[name]}
  })();
  (el && el.isConnected ? el : target).dispatchEvent(new KeyboardEvent('keyup', key));
  return acted ? 'pressed' : 'unhandled';
})()`;
}

export function arcScrollExpression(deltaX: number, deltaY: number): string {
  return `(() => { window.scrollBy(${JSON.stringify(deltaX)}, ${JSON.stringify(deltaY)}); return true; })()`;
}
