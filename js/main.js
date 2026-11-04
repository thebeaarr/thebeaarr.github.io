/**
 * Entry point: loads content, wires the interpreter to the terminal UI,
 * and prints the welcome screen.
 */
import { config } from './config.js';
import { loadData } from './data.js';
import { Interpreter } from './interpreter.js';
import { createCommands, photoNode, bannerNode } from './commands.js';
import { Terminal } from './terminal.js';
import { h, cmd, muted } from './render.js';

const $ = (id) => document.getElementById(id);

function welcomeNode(profile) {
  return h('section', { class: 'welcome', 'aria-label': 'Introduction' },
    bannerNode(),
    h('div', { class: 'intro' },
      photoNode(profile),
      h('div', { class: 'intro-text' },
        h('h1', { class: 'intro-name' }, profile.name),
        profile.tagline ? h('p', { class: 'intro-tagline' }, profile.tagline) : null,
        h('p', {}, 'Welcome. This portfolio is a terminal: type ', cmd('help'),
          ' and press ', h('kbd', {}, 'Enter'), ' to see what you can explore.'),
        h('p', { class: 'muted' }, 'Start with ', cmd('about'), ', ', cmd('projects'), ', ', cmd('repos'), ' or ', cmd('contact'), '.'))));
}

async function init() {
  const { prompt } = config.site;
  const promptText = `${prompt.user}@${prompt.host}:~$`;
  $('prompt').textContent = promptText;

  const { data, errors } = await loadData(config.data);
  for (const [key, msg] of Object.entries(errors)) console.warn(`[data] ${key}: ${msg}`);

  const ctx = { config, data, errors };
  ctx.interpreter = new Interpreter(createCommands(), ctx);

  const terminal = new Terminal({
    root: $('terminal'),
    scroller: $('term-body'),
    output: $('output'),
    form: $('prompt-form'),
    input: $('cmd-input'),
    prompt: promptText,
    interpreter: ctx.interpreter,
    ctx,
  });

  terminal.print(welcomeNode(config.profile));
  $('cmd-input').disabled = false;
  if (!terminal.coarsePointer) terminal.focusInput();

  // Deep links: lakhdar.me/#projects or #projects/badass run that command on load.
  const hash = decodeURIComponent(location.hash.slice(1)).replace(/\//g, ' ').trim();
  if (hash && ctx.interpreter.resolve(hash.split(' ')[0])) terminal.execute(hash);
  else if (Object.keys(errors).length) terminal.print(h('div', { class: 'out-line muted' }, 'Some content failed to load; related commands may be limited.'));
}

init().catch((err) => {
  console.error(err);
  $('output').append(h('div', { class: 'out-line error' }, 'The terminal failed to start. Please reload the page.'));
  $('output').append(h('div', { class: 'out-line' }, muted('Plain links: '), h('a', { href: 'https://github.com/thebeaarr', class: 'out-link' }, 'github.com/thebeaarr')));
});
