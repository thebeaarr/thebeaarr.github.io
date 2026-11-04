/**
 * Minimal, unauthenticated GitHub REST client.
 *
 * - Public endpoints only; no tokens ever live in frontend code.
 * - Responses are cached in sessionStorage to stay well within the
 *   anonymous rate limit (60 requests / hour / IP).
 * - Independent of the terminal: returns plain data or throws GitHubError.
 */
const API = 'https://api.github.com';
const CACHE_PREFIX = 'gh-cache:';
const CACHE_TTL_MS = 15 * 60 * 1000;
const memoryCache = new Map();

export class GitHubError extends Error {
  constructor(message, { status, rateLimited = false, resetAt = null } = {}) {
    super(message);
    this.name = 'GitHubError';
    this.status = status;
    this.rateLimited = rateLimited;
    this.resetAt = resetAt;
  }
}

function readCache(key) {
  if (memoryCache.has(key)) return memoryCache.get(key);
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const { at, value } = JSON.parse(raw);
    if (Date.now() - at > CACHE_TTL_MS) return null;
    memoryCache.set(key, value);
    return value;
  } catch {
    return null;
  }
}

function writeCache(key, value) {
  memoryCache.set(key, value);
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ at: Date.now(), value }));
  } catch {
    /* storage unavailable or full — memory cache still works */
  }
}

async function request(path) {
  const cached = readCache(path);
  if (cached) return cached;

  let res;
  try {
    res = await fetch(API + path, { headers: { Accept: 'application/vnd.github+json' } });
  } catch {
    throw new GitHubError('Network error while contacting GitHub.');
  }

  if (!res.ok) {
    const remaining = res.headers.get('x-ratelimit-remaining');
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    const rateLimited = (res.status === 403 || res.status === 429) && remaining === '0';
    const resetAt = reset ? new Date(reset * 1000) : null;
    const message = rateLimited
      ? 'GitHub API rate limit reached.'
      : res.status === 404 ? 'Not found on GitHub.' : `GitHub API error (HTTP ${res.status}).`;
    throw new GitHubError(message, { status: res.status, rateLimited, resetAt });
  }

  const json = await res.json();
  writeCache(path, json);
  return json;
}

function normalizeRepo(r) {
  return {
    name: r.name,
    owner: r.owner?.login,
    description: r.description,
    language: r.language,
    topics: Array.isArray(r.topics) ? r.topics : [],
    url: r.html_url,
    homepage: r.homepage || null,
    stars: r.stargazers_count ?? 0,
    fork: Boolean(r.fork),
    archived: Boolean(r.archived),
    pushedAt: r.pushed_at,
  };
}

export async function getUser(username) {
  const u = await request(`/users/${encodeURIComponent(username)}`);
  return {
    login: u.login,
    name: u.name,
    bio: u.bio,
    url: u.html_url,
    publicRepos: u.public_repos,
    followers: u.followers,
  };
}

/** Public repositories for a user, most recently pushed first. */
export async function getRepos(username, { includeForks = false } = {}) {
  const list = await request(`/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`);
  return list
    .map(normalizeRepo)
    .filter((r) => includeForks || !r.fork)
    .sort((a, b) => (b.pushedAt || '').localeCompare(a.pushedAt || ''));
}

export async function getRepo(owner, name) {
  return normalizeRepo(await request(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`));
}
