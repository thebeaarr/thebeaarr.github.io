/**
 * Loads the structured content files (projects, experience, skills).
 * Failures are captured per file so one broken file never breaks the terminal.
 */
async function loadJson(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

export async function loadData(paths) {
  const entries = Object.entries(paths);
  const results = await Promise.allSettled(entries.map(([, p]) => loadJson(p)));
  const data = {};
  const errors = {};
  results.forEach((r, i) => {
    const key = entries[i][0];
    if (r.status === 'fulfilled') data[key] = r.value;
    else errors[key] = r.reason?.message || String(r.reason);
  });
  return { data, errors };
}

/** Checks whether a static file (e.g. the resume PDF) is actually published. */
export async function fileExists(path, expectedType) {
  try {
    const res = await fetch(path, { method: 'HEAD', cache: 'no-cache' });
    if (!res.ok) return false;
    if (!expectedType) return true;
    const type = res.headers.get('content-type') || '';
    return type.includes(expectedType);
  } catch {
    return false;
  }
}
