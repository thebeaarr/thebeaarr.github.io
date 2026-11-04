/**
 * Terminal UI: input handling, history, autocomplete display and output.
 * Knows nothing about portfolio content — it hands parsed input to the
 * interpreter and renders whatever nodes commands print.
 */
import { tokenize } from './interpreter.js';
import { h, cmd, muted, line, errorLine } from './render.js';

const HISTORY_KEY = 'terminal-history';
const HISTORY_MAX = 100;

// Common shell commands people try out of habit.
const SHELL_HABITS = new Set(['ls', 'cd', 'cat', 'pwd', 'sudo', 'rm', 'vim', 'vi', 'nano', 'exit', 'mkdir', 'touch', 'echo', 'su', 'ssh', 'bash', 'sh']);

export class Terminal {
  constructor({ root, scroller, output, form, input, prompt, interpreter, ctx }) {
    Object.assign(this, { root, scroller, output, form, input, prompt, interpreter, ctx });
    this.history = this.loadHistory();
    this.historyIndex = this.history.length;
    this.draft = '';
    this.coarsePointer = window.matchMedia('(pointer: coarse)').matches;
    this.bind();
  }

  /* ---------- history ---------- */

  loadHistory() {
    try {
      const stored = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(stored) ? stored.filter((s) => typeof s === 'string').slice(-HISTORY_MAX) : [];
    } catch {
      return [];
    }
  }

  pushHistory(entry) {
    if (this.history[this.history.length - 1] !== entry) this.history.push(entry);
    if (this.history.length > HISTORY_MAX) this.history.shift();
    this.historyIndex = this.history.length;
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(this.history));
    } catch {
      /* storage unavailable — history still works for this page view */
    }
  }

  browseHistory(direction) {
    if (!this.history.length) return;
    if (this.historyIndex === this.history.length) this.draft = this.input.value;
    this.historyIndex = Math.max(0, Math.min(this.history.length, this.historyIndex + direction));
    this.setInput(this.historyIndex === this.history.length ? this.draft : this.history[this.historyIndex]);
  }

  /* ---------- input ---------- */

  setInput(value) {
    this.input.value = value;
    const end = value.length;
    // Defer so the caret lands at the end after the browser's own key handling.
    requestAnimationFrame(() => this.input.setSelectionRange(end, end));
  }

  focusInput() {
    this.input.focus({ preventScroll: true });
  }

  bind() {
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = this.input.value;
      this.input.value = '';
      this.draft = '';
      this.execute(value);
    });

    this.input.addEventListener('keydown', (e) => this.onKeyDown(e));

    // Clickable commands anywhere in the terminal (output, quick bar).
    this.root.addEventListener('click', (e) => {
      const button = e.target.closest('.cmd-link');
      if (button) {
        e.preventDefault();
        this.execute(button.dataset.cmd);
        if (!this.coarsePointer) this.focusInput();
        return;
      }
      // Clicking empty terminal space focuses the prompt (unless selecting text).
      if (e.target.closest('a, button, input, img')) return;
      if (window.getSelection()?.toString()) return;
      if (e.target.closest('.term-body')) this.focusInput();
    });

    // Start typing anywhere to focus the prompt.
    document.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.target === this.input) return;
      if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
      if (e.ctrlKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        this.clear();
        this.focusInput();
        return;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // Space/Enter on a focused button should still activate it.
        if ((e.key === ' ') && e.target.closest?.('button, a')) return;
        this.focusInput();
      }
    });
  }

  onKeyDown(e) {
    const key = e.key;
    if (key === 'ArrowUp') {
      e.preventDefault();
      this.browseHistory(-1);
    } else if (key === 'ArrowDown') {
      e.preventDefault();
      this.browseHistory(1);
    } else if (key === 'Tab') {
      if (e.shiftKey) return; // keep Shift+Tab for leaving the input
      e.preventDefault();
      this.autocomplete();
    } else if (e.ctrlKey && key.toLowerCase() === 'l') {
      e.preventDefault();
      this.clear();
    } else if (e.ctrlKey && key.toLowerCase() === 'c' && this.input.selectionStart === this.input.selectionEnd) {
      e.preventDefault();
      this.output.append(this.echoNode(`${this.input.value}^C`));
      this.input.value = '';
      this.historyIndex = this.history.length;
      this.scrollToBottom();
    } else if (key === 'Escape') {
      this.input.value = '';
      this.historyIndex = this.history.length;
    }
  }

  autocomplete() {
    const { value, options } = this.interpreter.complete(this.input.value);
    if (value !== this.input.value) this.setInput(value);
    if (options.length > 1) {
      const block = h('div', { class: 'cmd-block' }, this.echoNode(this.input.value),
        h('div', { class: 'completions' }, options.map((o) => h('span', {}, o))));
      this.output.append(block);
      this.scrollToBottom();
    }
  }

  /* ---------- output ---------- */

  echoNode(text) {
    return h('div', { class: 'echo' }, h('span', { class: 'prompt', 'aria-hidden': 'true' }, this.prompt), ' ', h('span', { class: 'echo-cmd' }, text));
  }

  /** Output API handed to commands, scoped to one command's block. */
  createOut(block) {
    return {
      print: (...nodes) => {
        for (const node of nodes.flat()) if (node) block.append(node);
        this.reveal(block);
      },
      status: (message) => {
        const el = h('div', { class: 'out-line status' }, h('span', { class: 'spinner', 'aria-hidden': 'true' }), message);
        block.append(el);
        this.reveal(block);
        return el;
      },
      clear: () => this.clear(),
      history: () => [...this.history],
    };
  }

  print(...nodes) {
    const block = h('div', { class: 'cmd-block' });
    this.output.append(block);
    this.createOut(block).print(...nodes);
  }

  clear() {
    this.output.replaceChildren();
  }

  scrollToBottom() {
    this.scroller.scrollTop = this.scroller.scrollHeight;
  }

  /** Keep the newest output visible; long output is shown from its start. */
  reveal(block) {
    if (!block.isConnected) return;
    const tall = block.offsetHeight > this.scroller.clientHeight * 0.85;
    // .term-body is position:relative, so offsetTop is measured from the scroller.
    if (tall) this.scroller.scrollTop = block.offsetTop - 8;
    else this.scrollToBottom();
  }

  /* ---------- execution ---------- */

  async execute(raw) {
    const text = String(raw ?? '').trim();
    const block = h('div', { class: 'cmd-block' }, this.echoNode(text));
    this.output.append(block);
    this.historyIndex = this.history.length;

    if (!text) return this.scrollToBottom();
    this.pushHistory(text);

    const [name, ...args] = tokenize(text);
    const command = this.interpreter.resolve(name);
    const out = this.createOut(block);

    if (!command) return this.unknown(name, out);
    try {
      await command.run(args, out, this.ctx);
    } catch (err) {
      console.error(err);
      out.print(errorLine(`${command.name}: something went wrong. Please try again.`));
    }
  }

  unknown(name, out) {
    if (SHELL_HABITS.has(name.toLowerCase())) {
      out.print(errorLine(`${name}: not available here`),
        line(muted('This is a portfolio interface, not a real shell. Type '), cmd('help'), muted(' to see what you can do.')));
      return;
    }
    const suggestions = this.interpreter.suggest(name);
    out.print(errorLine(`command not found: ${name}`),
      suggestions.length
        ? line(muted('Did you mean '), ...suggestions.flatMap((s, i) => [i ? muted(' or ') : null, cmd(s)]), muted('?'))
        : line(muted('Type '), cmd('help'), muted(' to list available commands.')));
  }
}
