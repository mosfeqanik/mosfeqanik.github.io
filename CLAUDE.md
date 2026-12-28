# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is a static one-page portfolio site for Mosfeq Anik, published via GitHub Pages at `mosfeqanik.github.io`. It is based on a "Tooplate" HTML/CSS/JS template (Bootstrap 4 + jQuery), with no package manager or test suite. `index.html` is assembled from partials via GitHub Pages' built-in Jekyll build (`{% include %}`) — see Development below.

## Development

`index.html` uses Jekyll `{% include %}` tags to pull in each section from `_includes/*.html` (see Structure). This means **opening `index.html` directly in a browser, or serving it with a plain static server (e.g. `python3 -m http.server`), will NOT render the sections** — you'll see the literal `{% include %}` tags, because only Jekyll processes them. Changes to `_includes/*.html`, `css/`, or `js/` still take effect on refresh once served through Jekyll.

To preview locally, run Jekyll:
```
jekyll serve
```
This machine's system Ruby (2.6, at `/usr/bin/ruby`) is too old for modern Jekyll. A newer Ruby was installed via Homebrew (`brew install ruby`) along with Jekyll 4.4.1, at `/opt/homebrew/opt/ruby/bin/ruby` and `/opt/homebrew/lib/ruby/gems/4.0.0/bin/jekyll`. Put those on `PATH` first, e.g.:
```
export PATH="/opt/homebrew/opt/ruby/bin:/opt/homebrew/lib/ruby/gems/4.0.0/bin:$PATH"
jekyll serve
```
If neither is available (fresh machine), install Jekyll the same way before previewing, or just push and check the live site — GitHub Pages runs Jekyll automatically on every push to the default branch, so the includes always render correctly there even without a local Jekyll install.

- `sass/tooplate-style.scss` is the source of `css/tooplate-style.css`. There is no configured Sass compiler in this repo (no package.json) — if you edit the `.scss`, compile it manually (e.g. with the `sass` CLI: `sass sass/tooplate-style.scss css/tooplate-style.css`) and keep both files in sync. If you only need a small style tweak, editing `css/tooplate-style.css` directly and mirroring the change in the `.scss` is acceptable.
- Deployment is implicit: this is the root of a GitHub Pages user site, so anything pushed to the default branch is live immediately at the site URL (after GitHub's Jekyll build completes, usually under a minute).

## Structure (current design)

The live page uses a framework-free redesign (no Bootstrap/jQuery):

- `index.html` — `<head>` meta, then `{% include site/*.html %}` for each section, then `js/site.js`.
- `_includes/site/` — `nav`, `hero` (headline + stats), `work` (#work), `about` (#about + #services), `experience` (#experience), `contact` (#contact, Formspree form), `footer`.
- `_data/projects.yml` — the project cards (name, year, tags, client, image, summary, links). Add/edit projects here, not in HTML.
- `_data/experience.yml` — `jobs` and `education` lists for the Experience section.
- `css/site.css` — all styles; colour tokens on `:root`, dark mode via `prefers-color-scheme` and `data-theme`.
- `js/site.js` — theme toggle, mobile menu, reveal-on-scroll, form validation.
- `images/project/web/` — 1600px-wide resized copies of `images/project/*` used by the cards (originals are ~6400px). Resize new screenshots the same way before adding them.
- `images/avatar.jpg` — headshot cropped from the banner image.

## Share card and SEO tags

- The title, description, keywords, Open Graph/X tags, canonical link and JSON-LD live in the `<head>` of both `index.html` and `react/index.html`. Keep the two in sync. When the job title, employer or social links change, update the JSON-LD too.
- `images/share-card.jpg` (1200×630, keep it under 300 KB) is the link-preview image. Its source is `design/share-card.html` (not published). To regenerate it, screenshot that page with headless Chrome at 1200×630 and save as JPEG, then copy it to `react/public/images/`. Keep text out of the bottom-left fifth, where X overlays its own label.
- `robots.txt` and `sitemap.xml` are plain files at the root, with copies in `react/public/`.

## React + TypeScript version (`react/`)

A Vite + React 19 + TypeScript port of the same page lives in `react/`. It is **not** what GitHub Pages serves yet (the live site is still the Jekyll build above; `react/` is listed under `exclude` in `_config.yml`).

- `cd react && npm install`, then `npm run dev` (dev server), `npm run build` (typecheck + build to `react/dist/`), `npm run preview`.
- Content: `react/src/data/projects.ts` (project cards) and `react/src/data/profile.ts` (bio, stats, services, jobs, education, socials). These duplicate `_data/*.yml`: keep both in sync while both versions exist.
- Hero: headline on the left, a fan of five tilted phone screens on the right (`FAN` in `Hero.tsx`, styles `.hero__top` / `.fan*` in `site.css`; three cards on phones). The screens in `react/public/images/hero/` are straightened crops of the project posters.
- Components: `react/src/components/` (Nav, Hero, Work, About + services, Experience, Contact with Formspree form, Footer). Hooks: `useTheme` (dark mode toggle), `useReveal` (fade-in on scroll), `useDissolveTitles` (pixel-dust cursor effect on every `h1`/`h2`: a per-heading low-res mask canvas applied as CSS `mask-image`, plus one fixed full-screen canvas for the particles; off on touch screens and with reduced motion).
- Selected work (`Work.tsx` + `styles/work-stage.css`) differs from the Jekyll version: a starfield "stage" (its own `--st-*` colour variables, light by default and dark under the dark theme) with a category index filter, a bubble cluster around a centre preview, a "Now showing" panel and a `<dialog>` for project details. Bubble positions are the `SLOTS` array (14 slots evenly spaced on a ring, one per project); adding a 15th project means recomputing the ring so nothing overlaps. Filter categories come from `CATEGORIES` / each project's `categories` in `projects.ts`. Each bubble shows the project's `mark`: a logo image (`react/public/images/logos/`, cropped from the mockup posters), a two-colour wordmark, or an icon badge (`ICON_PATHS` in `Work.tsx`); the full mockup appears in the centre circle and the dialog. Until a bubble is hovered (`activeIndex` is `null`), the centre circle shows the CodZen icon and "Now showing" shows the full CodZen logo (`CodzenLogo.tsx`, SVG paths taken from codzen.com, drawn in `currentColor`). Always run `npm run build` after CSS changes: the dev server tolerates invalid CSS that the production minifier rejects.
- Styles: `react/src/styles/site.css` is a copy of `css/site.css`. Images are copied into `react/public/images/`.

## Structure (legacy Tooplate template, no longer referenced by index.html)

- `index.html` — the page shell: `<head>`, front matter (`---\n---`, required to trigger Jekyll's Liquid processing), the `{% include %}` calls for each section, and the closing `<script>` tags/inline form-validation script.
- `_includes/` — one file per section, each pulled into `index.html` via `{% include %}`: `nav.html`, `about.html` (`#about`), `projects.html` (`#project`), `resume.html` (`#resume`, Experiences + Education), `contact.html` (`#contact`), `footer.html`. Content edits (bio, project list, resume/experience entries, contact info) happen in the relevant include file, not `index.html`.
- `css/` — Bootstrap, Owl Carousel, Unicons, and the compiled `tooplate-style.css`.
- `js/custom.js` — the only hand-written JS; wires up Headroom.js (sticky nav), Owl Carousel, and smooth scrolling. Other `js/*.js` files are third-party libraries, not to be edited.
- `images/` — profile photo and `images/project/` screenshots referenced by the `#project` section.
- `font/` — Unicons icon font files.

## Notes

- Because this is a personal portfolio, "content" changes (bio text, job history, project entries, links) are as common as code changes — check `index.html` first for these.
- Third-party vendor files (`bootstrap.*`, `jquery*`, `owl.carousel.*`, `popper.min.js`, `Headroom.js`, `unicons.css`) should not be modified; update by replacing with a newer vendored copy if needed.
