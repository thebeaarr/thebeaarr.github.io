/**
 * Command definitions.
 *
 * Each command: { name, aliases?, description, usage?, examples?, hidden?,
 *                 complete?(args) → string[], run(args, out, ctx) }
 *
 * Commands only read from `ctx.config` / `ctx.data` and the GitHub client,
 * so personal content can change without touching this file.
 */
import * as gh from './github.js';
import { fileExists } from './data.js';
import {
  h, link, cmd, muted, accent, line, heading, placeholder, fields, list, tags, block, spacer, errorLine,
} from './render.js';

/* ---------- shared bits ---------- */

const GLYPHS = {
  L: ['██╗     ', '██║     ', '██║     ', '██║     ', '███████╗', '╚══════╝'],
  A: [' █████╗ ', '██╔══██╗', '███████║', '██╔══██║', '██║  ██║', '╚═╝  ╚═╝'],
  K: ['██╗  ██╗', '██║ ██╔╝', '█████╔╝ ', '██╔═██╗ ', '██║  ██╗', '╚═╝  ╚═╝'],
  H: ['██╗  ██╗', '██║  ██║', '███████║', '██╔══██║', '██║  ██║', '╚═╝  ╚═╝'],
  D: ['██████╗ ', '██╔══██╗', '██║  ██║', '██║  ██║', '██████╔╝', '╚═════╝ '],
  R: ['██████╗ ', '██╔══██╗', '██████╔╝', '██╔══██╗', '██║  ██║', '╚═╝  ╚═╝'],
};

export function bannerNode(word = 'LAKHDAR') {
  const rows = GLYPHS.L.map((_, i) => [...word].map((ch) => GLYPHS[ch]?.[i] ?? '').join(''));
  return h('pre', { class: 'banner', 'aria-label': word.toLowerCase(), role: 'img' }, rows.join('\n'));
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

export function photoNode(profile, size = 'large') {
  if (profile.photo) {
    return h('figure', { class: `photo photo-${size}` },
      h('img', { src: profile.photo, alt: profile.photoAlt || profile.name, width: 160, height: 160, decoding: 'async' }));
  }
  return h('figure', { class: `photo photo-${size} photo-placeholder`, role: 'img', 'aria-label': 'Profile photo not configured yet' },
    h('span', { class: 'photo-initials', 'aria-hidden': 'true' }, initials(profile.name)),
    h('figcaption', {}, 'photo: not set'));
}

const ghUrl = (user) => `https://github.com/${user}`;

function githubErrorNode(err) {
  const parts = [err.message];
  if (err.rateLimited && err.resetAt) parts.push(` Try again after ${err.resetAt.toLocaleTimeString()}.`);
  return errorLine(parts.join(''));
}

function repoNode(repo, { showOwner = false } = {}) {
  const meta = [
    repo.language ? h('span', { class: 'repo-lang' }, repo.language) : null,
    repo.stars ? h('span', { class: 'repo-stars', title: `${repo.stars} stars` }, `★ ${repo.stars}`) : null,
    repo.fork ? muted('fork') : null,
    repo.archived ? muted('archived') : null,
    showOwner ? muted(`@${repo.owner}`) : null,
  ];
  return h('article', { class: 'repo' },
    h('div', { class: 'repo-head' }, link(repo.url, repo.name), h('span', { class: 'repo-meta' }, meta)),
    h('div', { class: 'repo-desc' }, repo.description || muted('no description')),
    repo.topics.length ? tags(repo.topics.map((t) => `#${t}`)) : null);
}

const projectRepoUrl = (repo) => (typeof repo === 'string' ? repo : repo ? `${ghUrl(repo.account)}/${repo.name}` : null);

/* ---------- commands ---------- */

export function createCommands() {
  const commands = [
    {
      name: 'help',
      aliases: ['?', 'man'],
      description: 'List commands, or show usage for one',
      usage: 'help [command]',
      examples: ['help', 'help projects'],
      complete: (args, ctx) => (args.length ? [] : ctx.interpreter.visible().map((c) => c.name)),
      run(args, out, ctx) {
        if (args[0]) return helpFor(args[0], out, ctx);
        out.print(
          heading('Available commands'),
          h('div', { class: 'help-grid' }, ctx.interpreter.visible().map((c) => [
            h('div', { class: 'help-cmd' }, cmd(c.name)),
            h('div', { class: 'help-desc' }, c.description,
              c.aliases?.length ? muted(`  (${c.aliases.filter((a) => a !== '?').join(', ')})`) : null),
          ])),
          spacer(),
          heading('How to use'),
          list([
            ['Type a command and press ', h('kbd', {}, 'Enter'), '. Click any ', accent('highlighted'), ' command to run it.'],
            [h('kbd', {}, 'Tab'), ' autocompletes commands and arguments (try ', h('code', {}, 'projects '), h('kbd', {}, 'Tab'), ').'],
            [h('kbd', {}, '↑'), ' / ', h('kbd', {}, '↓'), ' browse history. ', h('kbd', {}, 'Ctrl'), '+', h('kbd', {}, 'L'), ' clears the screen.'],
            ['Commands that take arguments: ', cmd('help projects'), ', ', cmd('help repos'), '.'],
          ], 'bullets'),
        );
      },
    },
    {
      name: 'whoami',
      description: 'Short introduction',
      run(_args, out, { config }) {
        const { name, tagline } = config.profile;
        out.print(line(accent(name)), line(tagline || placeholder('tagline not configured')),
          line(muted('More: '), cmd('about'), muted(' · '), cmd('projects'), muted(' · '), cmd('contact')));
      },
    },
    {
      name: 'about',
      aliases: ['bio'],
      description: 'Biography and photo',
      run(_args, out, { config }) {
        const p = config.profile;
        const bio = p.bio?.length
          ? p.bio.map((para) => h('p', {}, para))
          : [h('p', {}, placeholder('biography not configured yet'))];
        out.print(h('div', { class: 'about' }, photoNode(p),
          h('div', { class: 'about-text' },
            h('div', { class: 'about-name' }, p.name),
            p.tagline ? h('p', { class: 'muted' }, p.tagline) : null,
            ...bio,
            p.location ? h('p', {}, muted('location: '), p.location) : null)));
      },
    },
    {
      name: 'projects',
      aliases: ['project', 'proj'],
      description: 'Featured projects, or details for one',
      usage: 'projects [name]',
      examples: ['projects', 'projects badass'],
      complete: (args, { data }) => (args.length ? [] : (data.projects?.projects || []).map((p) => p.slug)),
      run(args, out, ctx) {
        const projects = ctx.data.projects?.projects;
        if (!projects) return out.print(errorLine(`Could not load projects: ${ctx.errors.projects || 'unknown error'}`));
        const featured = projects.filter((p) => p.featured !== false);

        if (!args[0]) {
          if (!featured.length) return out.print(line(placeholder('no projects configured yet')));
          out.print(heading('Featured projects', `(${featured.length})`),
            h('div', { class: 'project-list' }, featured.map((p) => [
              h('div', {}, cmd(`projects ${p.slug}`, p.slug)),
              h('div', {}, h('span', { class: 'project-name' }, p.name), ' ', p.summary ? muted(`— ${p.summary}`) : placeholder('summary pending')),
            ])),
            spacer(),
            line(muted('Details: '), h('code', {}, 'projects <name>'), muted('  ·  all public code: '), cmd('repos')));
          return;
        }

        const query = args.join(' ').toLowerCase();
        const project = projects.find((p) => p.slug.toLowerCase() === query || p.name.toLowerCase() === query);
        if (!project) {
          out.print(errorLine(`projects: no project named "${args.join(' ')}"`),
            line(muted('Available: '), ...featured.flatMap((p, i) => [i ? muted(', ') : null, cmd(`projects ${p.slug}`, p.slug)])));
          return;
        }
        renderProject(project, out);
      },
    },
    {
      name: 'github',
      aliases: ['gh'],
      description: 'GitHub profiles',
      async run(_args, out, { config }) {
        const accounts = config.github.accounts;
        out.print(heading('GitHub profiles'));
        const rows = accounts.map((acc) => {
          const stats = h('span', { class: 'muted' }, 'loading…');
          out.print(h('div', { class: 'gh-profile' },
            h('div', {}, accent(`@${acc.username}`), acc.role ? muted(`  ${acc.role}`) : null),
            h('div', {}, link(ghUrl(acc.username))),
            h('div', {}, stats),
            h('div', {}, cmd(`repos ${acc.username}`, `→ repos ${acc.username}`))));
          return { acc, stats };
        });
        await Promise.all(rows.map(async ({ acc, stats }) => {
          try {
            const u = await gh.getUser(acc.username);
            stats.replaceChildren(`${u.publicRepos} public repos · ${u.followers} followers`, u.bio ? ` · ${u.bio}` : '');
          } catch (err) {
            stats.replaceChildren(err.rateLimited ? 'stats unavailable (GitHub rate limit)' : 'stats unavailable');
          }
        }));
      },
    },
    {
      name: 'repos',
      aliases: ['repo', 'repositories'],
      description: 'Public repositories (live from GitHub)',
      usage: 'repos [account] [--all]',
      examples: ['repos', 'repos l4khd4r', 'repos thebeaarr', 'repos thebeaarr --all'],
      complete: (args, { config }) => (args.length ? ['--all'] : [...config.github.accounts.map((a) => a.username), '--all']),
      async run(args, out, { config }) {
        const includeForks = args.includes('--all');
        const name = args.find((a) => !a.startsWith('--'));
        const known = config.github.accounts.map((a) => a.username);
        if (name && !known.some((k) => k.toLowerCase() === name.toLowerCase())) {
          out.print(errorLine(`repos: unknown account "${name}"`),
            line(muted('Accounts: '), ...known.flatMap((k, i) => [i ? muted(', ') : null, cmd(`repos ${k}`, k)])));
          return;
        }
        const targets = name ? known.filter((k) => k.toLowerCase() === name.toLowerCase()) : known;
        const limit = name ? Infinity : 6;

        const loading = out.status(`fetching repositories from api.github.com …`);
        const results = await Promise.allSettled(targets.map((u) => gh.getRepos(u, { includeForks })));
        loading.remove();

        results.forEach((r, i) => {
          const user = targets[i];
          out.print(h('div', { class: 'out-heading' }, accent(`@${user}`), ' ', link(ghUrl(user), `github.com/${user}`)));
          if (r.status === 'rejected') {
            out.print(githubErrorNode(r.reason), line(muted('Browse directly: '), link(`${ghUrl(user)}?tab=repositories`)));
            return;
          }
          const repos = r.value;
          if (!repos.length) out.print(line(muted('no public repositories')));
          out.print(h('div', { class: 'repo-list' }, repos.slice(0, limit).map((repo) => repoNode(repo))));
          if (repos.length > limit) {
            out.print(line(muted(`… ${repos.length - limit} more  `), cmd(`repos ${user}`, `→ repos ${user}`)));
          }
          out.print(spacer());
        });
        if (!includeForks) out.print(line(muted('Forks hidden. Add '), h('code', {}, '--all'), muted(' to include them.')));
      },
    },
    {
      name: 'experience',
      aliases: ['exp', 'education', 'edu'],
      description: 'Education and professional experience',
      run(_args, out, { data, errors }) {
        const exp = data.experience;
        if (!exp) return out.print(errorLine(`Could not load experience: ${errors.experience || 'unknown error'}`));
        out.print(heading('Education'));
        if (!exp.education?.length) out.print(line(placeholder('education not configured yet')));
        for (const e of exp.education || []) {
          out.print(timelineEntry(e.institution, e.program, e.period, e.location, e.details));
        }
        out.print(spacer(), heading('Experience'));
        if (!exp.experience?.length) out.print(line(placeholder('experience not configured yet')));
        for (const e of exp.experience || []) {
          out.print(timelineEntry(e.role, e.organization, e.period, e.location, e.details));
        }
      },
    },
    {
      name: 'skills',
      aliases: ['stack'],
      description: 'Technical skills',
      run(_args, out, { data, errors }) {
        const cats = data.skills?.categories;
        if (!cats) return out.print(errorLine(`Could not load skills: ${errors.skills || 'unknown error'}`));
        out.print(heading('Skills'));
        if (!cats.length) return out.print(line(placeholder('skills not configured yet')));
        out.print(h('dl', { class: 'out-fields' }, cats.map((c) => [h('dt', {}, c.name), h('dd', {}, tags(c.items || []))])));
      },
    },
    {
      name: 'contact',
      aliases: ['social', 'socials'],
      description: 'Contact information and social links',
      run(_args, out, { config }) {
        const c = config.contact;
        const d = c.discord;
        const discord = d && (typeof d === 'string' ? d : h('span', {},
          d.url ? link(d.url, d.username) : d.username,
          d.displayName ? muted(`  (${d.displayName})`) : null));
        out.print(heading('Contact'), fields([
          ['email', c.email ? link(`mailto:${c.email}`, c.email) : null],
          ...(c.phone ? [['phone', link(`tel:${c.phone.replace(/[^\d+]/g, '')}`, c.phone)]] : []),
          ['linkedin', c.linkedin ? link(c.linkedin) : null],
          ['x', c.twitter ? link(c.twitter, c.twitter.replace(/^https?:\/\/(www\.)?/, '')) : null],
          ['discord', discord || null],
          ...config.github.accounts.map((a) => [`github`, link(ghUrl(a.username), `github.com/${a.username}`)]),
        ]));
      },
    },
    {
      name: 'load_resume',
      aliases: ['resume', 'cv'],
      description: 'Open or download my CV (PDF)',
      async run(_args, out, { config }) {
        const { path, downloadName } = config.resume;
        const loading = out.status('looking for resume …');
        const exists = path ? await fileExists(path, 'pdf') : false;
        loading.remove();
        if (!exists) {
          out.print(line(placeholder('resume not published yet')),
            line(muted('The CV has not been configured. In the meantime, see '), cmd('experience'), muted(' or '), cmd('contact'), muted('.')));
          return;
        }
        out.print(heading('Resume'),
          line(link(path, 'open in new tab ↗'), muted('   ·   '), link(path, `download ${downloadName || 'resume.pdf'}`, { download: downloadName || 'resume.pdf' })));
      },
    },
    {
      name: 'writing',
      aliases: ['blog', 'articles'],
      description: 'Articles and lab write-ups',
      run(_args, out, { config }) {
        out.print(heading('Writing'));
        if (!config.writing?.length) return out.print(line(placeholder('no articles yet')));
        out.print(list(config.writing.map((w) => [link(w.url, w.title), w.tags?.length ? ' ' : null, w.tags?.length ? tags(w.tags) : null]), 'bullets'));
      },
    },
    {
      name: 'banner',
      description: 'ASCII-art name banner',
      run(_args, out) {
        out.print(bannerNode());
      },
    },
    {
      name: 'history',
      description: 'Commands entered this session',
      run(_args, out) {
        const items = out.history();
        if (!items.length) return out.print(line(muted('history is empty')));
        out.print(h('ol', { class: 'out-list history' }, items.map((i) => h('li', {}, cmd(i)))));
      },
    },
    {
      name: 'clear',
      aliases: ['cls'],
      description: 'Clear the terminal (Ctrl+L)',
      run(_args, out) {
        out.clear();
      },
    },
  ];
  return commands;
}

/* ---------- renderers used by several commands ---------- */

function helpFor(name, out, { interpreter }) {
  const c = interpreter.resolve(name);
  if (!c) return out.print(errorLine(`help: no such command "${name}"`));
  out.print(heading(c.name), line(c.description), fields([
    ['usage', h('code', {}, c.usage || c.name)],
    ...(c.aliases?.length ? [['aliases', c.aliases.join(', ')]] : []),
    ...(c.examples?.length ? [['examples', h('span', {}, c.examples.flatMap((e, i) => [i ? muted('  ·  ') : null, cmd(e)]))]] : []),
  ]));
}

function timelineEntry(title, subtitle, period, location, details = []) {
  return block(
    h('div', {}, title ? h('span', { class: 'project-name' }, title) : placeholder('title'),
      subtitle ? ` — ${subtitle}` : muted(' — details pending')),
    h('div', { class: 'muted' }, [period, location].filter(Boolean).join(' · ') || ''),
    details?.length ? list(details, 'bullets') : null);
}

function prose(value) {
  if (!value) return placeholder();
  if (Array.isArray(value)) return h('pre', { class: 'out-pre' }, value.join('\n'));
  return value;
}

function renderProject(p, out) {
  const collab = p.collaboration || {};
  const repoUrl = projectRepoUrl(p.links?.repo);

  out.print(
    h('div', { class: 'project-title' }, accent(p.name), muted(`  ~/projects/${p.slug}`)),
    p.summary ? line(p.summary) : null,
    spacer(),
    fields([
      ['overview', prose(p.overview)],
      ['problem', prose(p.problem)],
      ['architecture', prose(p.architecture)],
      ['technologies', p.technologies?.length ? tags(p.technologies) : null],
      ['collaboration', collabNode(collab)],
      ...(collab.type === 'team' ? [
        ['team', collab.team?.length ? collab.team.join(', ') : placeholder('team members not listed')],
        ['team scope', prose(collab.teamWork)],
      ] : []),
      ['my contribution', collab.myContribution?.length ? list(collab.myContribution, 'bullets contribution') : null],
      ['repository', repoUrl ? link(repoUrl) : null],
      ['docs', p.links?.docs ? link(p.links.docs) : muted('—')],
      ['live demo', p.links?.demo ? link(p.links.demo) : muted('—')],
    ]),
  );

  if (p.media?.length) {
    out.print(spacer(), heading('Screenshots & diagrams'),
      h('div', { class: 'media-grid' }, p.media.map((m) => h('figure', { class: 'media' },
        link(m.src, h('img', { src: m.src, alt: m.alt || '', loading: 'lazy', decoding: 'async' })),
        m.caption ? h('figcaption', {}, m.caption) : null))));
  }

  // Enrich with live repository metadata (non-blocking, failures are quiet).
  const repo = p.links?.repo;
  if (repo && typeof repo === 'object') {
    const slot = line(muted('fetching repository metadata …'));
    out.print(slot);
    gh.getRepo(repo.account, repo.name)
      .then((r) => slot.replaceChildren(muted('github: '),
        r.language ? `${r.language}  ` : '', r.stars ? `★ ${r.stars}  ` : '',
        r.topics.length ? tags(r.topics.map((t) => `#${t}`)) : muted(`@${r.owner}`)))
      .catch(() => slot.remove());
  }
}

function collabNode(c) {
  if (c.type === 'team') return h('span', {}, h('span', { class: 'badge badge-team' }, 'team project'), muted('  my part is listed separately below'));
  if (c.type === 'solo') return h('span', { class: 'badge' }, 'solo project');
  return null;
}
