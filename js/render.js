/**
 * Safe DOM helpers for terminal output.
 * All text goes through text nodes — data is never parsed as HTML.
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

const SAFE_URL = /^(https?:|mailto:|tel:|\/|\.{0,2}\/|[\w.-]+\/|[\w.-]+\.\w+$|#)/i;

/** A link. External links open in a new tab; unsafe schemes are rendered as plain text. */
export function link(href, text = href, { download } = {}) {
  if (!href || !SAFE_URL.test(href) || /^\s*javascript:/i.test(href)) return h('span', {}, text);
  const external = /^https?:/i.test(href);
  return h('a', {
    href,
    class: 'out-link',
    target: external ? '_blank' : null,
    rel: external ? 'noopener noreferrer' : null,
    download: download || null,
  }, text);
}

/** A clickable command: runs `command` in the terminal when activated. */
export function cmd(command, label = command) {
  return h('button', { type: 'button', class: 'cmd-link', dataset: { cmd: command }, title: `Run "${command}"` }, label);
}

export const text = (value, cls) => h('span', { class: cls }, value);
export const muted = (value) => h('span', { class: 'muted' }, value);
export const accent = (value) => h('span', { class: 'accent' }, value);

export function line(...children) {
  return h('div', { class: 'out-line' }, ...children);
}

export function heading(title, sub) {
  return h('div', { class: 'out-heading' }, h('span', { class: 'accent' }, title), sub ? h('span', { class: 'muted' }, ` ${sub}`) : null);
}

/** Visibly marks content that has not been provided yet. */
export function placeholder(message = 'not configured yet') {
  return h('span', { class: 'placeholder' }, `[${message}]`);
}

/** Label / value rows, aligned in a grid. */
export function fields(rows) {
  const dl = h('dl', { class: 'out-fields' });
  for (const [label, value] of rows) {
    dl.append(h('dt', {}, label), h('dd', {}, value ?? placeholder()));
  }
  return dl;
}

export function list(items, cls = '') {
  return h('ul', { class: `out-list ${cls}`.trim() }, items.map((item) => h('li', {}, item)));
}

export function tags(values) {
  return h('span', { class: 'out-tags' }, values.map((v) => h('span', { class: 'tag' }, v)));
}

export function block(...children) {
  return h('div', { class: 'out-block' }, ...children);
}

export function spacer() {
  return h('div', { class: 'out-spacer', 'aria-hidden': 'true' });
}

export function errorLine(message) {
  return h('div', { class: 'out-line error' }, message);
}
