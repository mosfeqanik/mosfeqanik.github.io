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
- Hooks: `useTheme` (dark mode toggle), `useReveal` (fade-in on scroll), `useDissolveTitles` (pixel-dust cursor effect on every `h1`/`h2` except the moving Selected work heading: a per-heading low-res mask canvas applied as CSS `mask-image`, plus one fixed full-screen canvas for the particles; off on touch screens and with reduced motion).
- Styles: `src/styles/site.css` (colour tokens on `:root`, dark mode via `prefers-color-scheme` and `data-theme`) and `work-stage.css`.
- Images: `public/images/`. Project screenshots in `project/` are 1600px-wide copies of the full-size originals (mostly 6400px) in `images/project/`, which the site itself doesn't use. Resize new ones the same way.
- The site is built only from `index.html`, `src/`, `public/`, `scripts/` and the config files. `images/` and `design/` are source artwork and are not published.
- Hero: headline on the left, a fan of five tilted phone screens on the right (`FAN` in `Hero.tsx`, styles `.hero__top` / `.fan*` in `site.css`; three cards on phones). The screens in `images/hero/` are straightened crops of the project posters.

### Page-load intro (`src/loader.ts` + `loader.css`)

- Each hero phone screen is dealt onto a pile in the middle of the page once it has really loaded, with a percentage below. Then the cover fades and the pile flies to the hero and opens into the fan. The markup is in `index.html`, outside React.
- The pile is a copy of `.fan`, moved by CSS transforms, so changes to `FAN` carry over. The real fan is hidden until the copy arrives. Someone who arrives further down the page (`#work`) only sees a fade.
- It shows while `<html>` has `is-loading`. The script in the `<head>` sets that class, except for visitors who prefer reduced motion. If `loader.ts` never runs, a CSS animation removes the cover after 8 seconds.
- Entrance animations should wait for the cover to clear: start them through `afterLoader()`, as `useReveal` does.

### Selected work (`Work.tsx`, `src/ribbon.ts`, `work-stage.css`)

- A tall section (`height: 600vh`) with a sticky dark stage. Scrolling through it moves the two halves of the heading across the screen, sends the project cards along a 3D ribbon, and lands every card in a grid. `ribbon.ts` draws the cards with plain WebGL2, no 3D library.
- The grid is ordinary HTML buttons. `ribbon.ts` measures each `.slot__thumb` and draws the landed card exactly there, so change the grid's layout in CSS only. It is 5×3, or 3×5 on tall screens: with more than 15 projects, change `--cols` and `--rows`.
- The timing (`RIBBON_START`, `RIBBON_END`, `LANDING`) is in shares of the scroll distance, at the top of `ribbon.ts`.
- "See all projects" and keyboard focus on a card both scroll to the finished grid. Keep that working: it is how people skip the animation.
- Choosing a category (`CATEGORIES` and each project's `categories`) dims the other projects.
- With reduced motion, without WebGL2 or JavaScript, or on screens under 480px high, the section is a normal-height grid of images. The media query is in both `Work.tsx` (`RIBBON_QUERY`) and `work-stage.css`.
- Each project's `mark` is shown beside its name in the dialog: a logo image (`images/logos/`, cropped from the mockup posters), a two-colour wordmark, or an icon badge (`ICON_PATHS` in `Work.tsx`).
- The dialog keeps every project's details in the page and hides all but the open one, so search engines can read them.

## Share card and SEO tags

- The title, description, keywords, Open Graph/X tags, canonical link and JSON-LD live in the `<head>` of `index.html`. When the job title, employer or social links change, update `profile.ts`, the JSON-LD and `README.md` together.
- `public/images/share-card.jpg` (1200×630, keep it under 300 KB) is the link-preview image. Its source is `design/share-card.html` (not published). To regenerate it, screenshot that page with headless Chrome at 1200×630 and save as JPEG. Keep text out of the bottom-left fifth, where X overlays its own label.
- `robots.txt` and `sitemap.xml` are plain files in `public/`.
