# lakhdar.me

Interactive terminal portfolio. Static HTML/CSS/vanilla JS, deployed with GitHub Pages
(custom domain via `CNAME`). No build step, no dependencies.

## Run locally

ES modules and `fetch()` need an HTTP server (opening `index.html` via `file://` won't work):

```sh
python3 -m http.server 8000
# → http://localhost:8000
```

## Structure

```text
index.html            page shell, SEO metadata, no-JS fallback
css/main.css          tokens, base styles, desktop backdrop
css/terminal.css      window + output components
css/responsive.css    tablet / mobile
js/config.js          ← personal info (name, photo, bio, contact, GitHub accounts, resume)
js/main.js            bootstraps everything, welcome screen, #deep-links
js/terminal.js        UI: input, history, keys, output blocks
js/interpreter.js     parsing, command lookup, Tab completion, typo suggestions
js/commands.js        command definitions (content rendering)
js/render.js          safe DOM helpers (no innerHTML)
js/github.js          GitHub REST client (public, unauthenticated, cached)
js/data.js            JSON loader + file-exists check
data/projects.json    ← featured projects
data/experience.json  ← education + experience
data/skills.json      ← skills
assets/images/        ← profile photo, project screenshots
assets/resume/        ← resume.pdf
writing/              long-form write-ups
```

## Updating content

Nothing below requires touching the interpreter. Any `null` / empty value renders as an
amber `[not configured yet]` placeholder.

- **Photo**: put the file in `assets/images/` and set `profile.photo` in `js/config.js`.
- **Bio / contact / GitHub labels**: edit `js/config.js`.
- **Resume**: add `assets/resume/resume.pdf`. `load_resume` detects it automatically.
- **Skills**: `data/skills.json`
  ```json
  { "categories": [ { "name": "languages", "items": ["C", "C++", "Python"] } ] }
  ```
- **Experience**: `data/experience.json`
  ```json
  {
    "education":  [ { "institution": "", "program": "", "period": "", "location": "", "details": [] } ],
    "experience": [ { "role": "", "organization": "", "period": "", "location": "", "details": [] } ]
  }
  ```
- **Projects**: `data/projects.json`. The `slug` is what visitors type (`projects <slug>`).
  ```json
  {
    "slug": "badass",
    "name": "BADASS",
    "featured": true,
    "summary": "one line for the list view",
    "overview": "text",
    "problem": "text",
    "architecture": "text, or an array of lines rendered as a preformatted block",
    "technologies": ["..."],
    "collaboration": {
      "type": "team | solo",
      "team": ["teammate names or handles"],
      "teamWork": "what the team built overall",
      "myContribution": ["what *I* did, bullet by bullet"]
    },
    "media": [ { "src": "assets/images/badass-topology.png", "alt": "...", "caption": "..." } ],
    "links": {
      "repo": { "account": "thebeaarr", "name": "repo-name" },
      "docs": "https://… or a local path",
      "demo": null
    }
  }
  ```
  `links.repo` can also be a plain URL string. When it is `{account, name}`, the detail
  view also shows live language/stars/topics from GitHub.

## GitHub API

`repos` and `github` call the public GitHub REST API from the browser without a token
(60 requests/hour per visitor IP). Responses are cached in `sessionStorage` for 15 minutes,
and rate-limit errors fall back to a plain link. Never add a token to this code.
