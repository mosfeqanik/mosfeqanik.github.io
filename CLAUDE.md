# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

One-page portfolio site for Mosfeq Anik at `mosfeqanik.github.io`: a Vite + React 19 + TypeScript app at the repo root. The earlier Jekyll and Tooplate versions were removed in December 2026 and are still in the git history. `README.md` is the public introduction on the GitHub repo page: a short bio, selected work, contact links and how to run the site.

## Development

- `npm install`, then `npm run dev` (dev server), `npm run build` (typecheck, build to `dist/`, prerender), `npm run preview`.
- Always run `npm run build` after CSS changes: the dev server tolerates invalid CSS that the production minifier rejects.
- There is no test suite.

## Publishing

`.github/workflows/deploy.yml` builds the site and publishes `dist/` to GitHub Pages on every push to `master`. Pull requests only run the build. It needs **Settings > Pages > Source** set to "GitHub Actions"; with "Deploy from a branch", Pages would serve the unbuilt source and visitors would get a blank page.

## Prerendering

`npm run build` also renders the page to HTML (`src/entry-server.tsx`, `scripts/prerender.mjs`) and saves it into `dist/index.html`, so crawlers that don't run JavaScript can read the text. `main.tsx` then hydrates it. The first render must therefore give the same result at build time and in the browser: don't read `window`, `localStorage`, the date or random values while rendering. Read them in an effect, as `useTheme` and `Footer` do.

## Structure

- Content: `src/data/projects.ts` (project cards) and `src/data/profile.ts` (bio, stats, services, jobs, education, socials). The hero headline is in `Hero.tsx`.
- Components: `src/components/` (Nav, Hero, Work, About + services, Experience, Contact with Formspree form, Footer).
- Hooks: `useTheme` (dark mode toggle), `useReveal` (fade-in on scroll), `useDissolveTitles` (pixel-dust cursor effect on every `h1`/`h2`: a per-heading low-res mask canvas applied as CSS `mask-image`, plus one fixed full-screen canvas for the particles; off on touch screens and with reduced motion).
- Styles: `src/styles/site.css` (colour tokens on `:root`, dark mode via `prefers-color-scheme` and `data-theme`) and `work-stage.css`.
- Images: `public/images/`. Project screenshots in `project/` are 1600px-wide copies of the full-size originals (mostly 6400px) in `images/project/`, which the site itself doesn't use. Resize new ones the same way.
- The site is built only from `index.html`, `src/`, `public/`, `scripts/` and the config files. `images/` and `design/` are source artwork and are not published.
- Hero: headline on the left, a fan of five tilted phone screens on the right (`FAN` in `Hero.tsx`, styles `.hero__top` / `.fan*` in `site.css`; three cards on phones). The screens in `images/hero/` are straightened crops of the project posters.

### Selected work (`Work.tsx` + `work-stage.css`)

- A starfield "stage" (its own `--st-*` colour variables, light by default and dark under the dark theme) with a category index filter, a bubble cluster around a centre preview, a "Now showing" panel and a `<dialog>` for project details.
- Bubble positions are the `SLOTS` array (14 slots evenly spaced on a ring, one per project). Adding a 15th project means recomputing the ring so nothing overlaps.
- Filter categories come from `CATEGORIES` and each project's `categories` in `projects.ts`.
- Each bubble shows the project's `mark`: a logo image (`images/logos/`, cropped from the mockup posters), a two-colour wordmark, or an icon badge (`ICON_PATHS` in `Work.tsx`). The full mockup appears in the centre circle and the dialog.
- Until a bubble is hovered (`activeIndex` is `null`), the centre circle shows the CodZen icon and "Now showing" shows the full CodZen logo (`CodzenLogo.tsx`, SVG paths taken from codzen.com, drawn in `currentColor`).
- The dialog keeps every project's details in the page and hides all but the open one, so search engines can read them.

## Share card and SEO tags

- The title, description, keywords, Open Graph/X tags, canonical link and JSON-LD live in the `<head>` of `index.html`. When the job title, employer or social links change, update `profile.ts`, the JSON-LD and `README.md` together.
- `public/images/share-card.jpg` (1200×630, keep it under 300 KB) is the link-preview image. Its source is `design/share-card.html` (not published). To regenerate it, screenshot that page with headless Chrome at 1200×630 and save as JPEG. Keep text out of the bottom-left fifth, where X overlays its own label.
- `robots.txt` and `sitemap.xml` are plain files in `public/`.
