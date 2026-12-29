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

### Page-load intro (`src/loader.ts` + `loader.css`)

- A 0–100 counter that follows the real loading of the fonts and hero images, then a cover that breaks up into pixels. The markup is in `index.html`, outside React.
- It shows while `<html>` has `is-loading`. The script in the `<head>` sets that class, except for visitors who prefer reduced motion. If `loader.ts` never runs, a CSS animation removes the cover after 8 seconds.
- Entrance animations should wait for the cover to clear: start them through `afterLoader()`, as `useReveal` does.

### Selected work (`Work.tsx`, `src/ribbon.ts`, `work-stage.css`)

- A curved, tilted 3D ribbon of project screens on a stage that stays dark in both themes. `ribbon.ts` draws it with plain WebGL2, no 3D library. It drifts, can be dragged, and a click on a screen opens that project's `<dialog>`.
- The ribbon holds any number of projects: adding one to `projects.ts` is enough. Images load as they come round.
- `Work.tsx` holds the state (project in front, category, playing) and the ordinary HTML controls below the canvas: slider, pause, previous/next and "View details". Keyboard and screen-reader users rely on those, so keep them in step with the ribbon.
- Choosing a category (`CATEGORIES` and each project's `categories`) dims the other projects and stops the drift. Previous/next then skip the dimmed ones.
- Without WebGL2, a plain scrolling row of screens replaces the ribbon. With reduced motion the ribbon starts paused and moves without easing.
- Each project's `mark` is shown beside its name: a logo image (`images/logos/`, cropped from the mockup posters), a two-colour wordmark, or an icon badge (`ICON_PATHS` in `Work.tsx`).
- The dialog keeps every project's details in the page and hides all but the open one, so search engines can read them.

## Share card and SEO tags

- The title, description, keywords, Open Graph/X tags, canonical link and JSON-LD live in the `<head>` of `index.html`. When the job title, employer or social links change, update `profile.ts`, the JSON-LD and `README.md` together.
- `public/images/share-card.jpg` (1200×630, keep it under 300 KB) is the link-preview image. Its source is `design/share-card.html` (not published). To regenerate it, screenshot that page with headless Chrome at 1200×630 and save as JPEG. Keep text out of the bottom-left fifth, where X overlays its own label.
- `robots.txt` and `sitemap.xml` are plain files in `public/`.
