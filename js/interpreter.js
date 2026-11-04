/**
 * Command interpreter: parsing, lookup, autocomplete and suggestions.
 * It only dispatches to registered JavaScript handlers — nothing is ever
 * evaluated or executed as a shell command.
 */

/** Splits a line into tokens, honouring simple single/double quotes. */
export function tokenize(input) {
  const tokens = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m;
  while ((m = re.exec(input))) tokens.push(m[1] ?? m[2] ?? m[3]);
  return tokens;
}

function levenshtein(a, b) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

function commonPrefix(words) {
  if (!words.length) return '';
  let prefix = words[0];
  for (const w of words.slice(1)) {
    while (!w.startsWith(prefix)) prefix = prefix.slice(0, -1);
  }
  return prefix;
}

export class Interpreter {
  constructor(commands, ctx) {
    this.commands = commands;
    this.ctx = ctx;
    this.lookup = new Map();
    for (const c of commands) {
      for (const name of [c.name, ...(c.aliases || [])]) this.lookup.set(name.toLowerCase(), c);
    }
  }

  /** Commands shown in help, in definition order. */
  visible() {
    return this.commands.filter((c) => !c.hidden);
  }

  resolve(name) {
    return this.lookup.get(String(name).toLowerCase()) || null;
  }

  /** Closest known command names for a typo (distance ≤ 2). */
  suggest(name) {
    const lower = name.toLowerCase();
    return [...this.lookup.keys()]
      .map((key) => ({ key, d: levenshtein(lower, key) }))
      .filter(({ d, key }) => d <= Math.min(2, Math.max(1, Math.floor(key.length / 3))))
      .sort((a, b) => a.d - b.d)
      .map(({ key }) => this.resolve(key).name)
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .slice(0, 3);
  }

  /**
   * Tab completion.
   * Returns { value, options }: `value` is the new input text,
   * `options` lists candidates when the completion is ambiguous.
   */
  complete(input) {
    const endsWithSpace = /\s$/.test(input);
    const tokens = tokenize(input);
    if (endsWithSpace) tokens.push('');
    if (!tokens.length) return { value: input, options: this.visible().map((c) => c.name) };

    let candidates;
    const current = tokens[tokens.length - 1];
    if (tokens.length === 1) {
      // Prefer canonical names; fall back to aliases only when nothing else matches.
      const lower = current.toLowerCase();
      candidates = this.visible().map((c) => c.name);
      if (!candidates.some((c) => c.startsWith(lower))) {
        candidates = this.commands.flatMap((c) => c.aliases || []);
      }
    } else {
      const command = this.resolve(tokens[0]);
      if (!command?.complete) return { value: input, options: [] };
      candidates = command.complete(tokens.slice(1, -1), this.ctx) || [];
    }

    const matches = [...new Set(candidates)].filter((c) => c.toLowerCase().startsWith(current.toLowerCase()));
    if (!matches.length) return { value: input, options: [] };

    const head = tokens.slice(0, -1).join(' ');
    const join = (word) => (head ? `${head} ${word}` : word);

    if (matches.length === 1) return { value: `${join(matches[0])} `, options: [] };

    const prefix = commonPrefix(matches.map((m) => m.toLowerCase()));
    const value = prefix.length > current.length ? join(matches[0].slice(0, prefix.length)) : input;
    return { value, options: matches.sort() };
  }
}
