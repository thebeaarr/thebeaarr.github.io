# lakhdar.me

Personal portfolio of Mohamed Lakhdar. Static HTML + CSS with a few lines of vanilla JS,
deployed with GitHub Pages (custom domain via `CNAME`). No build step, no dependencies.

## Run locally

```sh
python3 -m http.server 8000
# → http://localhost:8000
```

## Structure

```text
index.html       all page content (about, projects, skills, education, writing, contact)
css/style.css    design tokens (dark + light via prefers-color-scheme) and layout
js/main.js       active-section highlight in the sidebar nav, footer year
assets/images/   profile photo
assets/resume/   resume.pdf (linked from the sidebar "Download résumé" button)
writing/         long-form write-ups
```

## Updating content

Everything is plain HTML in `index.html`:

- **Featured project**: copy an `<li class="card">` block inside `<ol class="cards">`.
- **Smaller project**: add a `<tr>` to the "Other work" table.
- **New article**: add the page under `writing/` and an `<li>` to the Writing list.
- **Colors**: edit the variables at the top of `css/style.css`.
