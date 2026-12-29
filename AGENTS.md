# AGENTS.md — Hologram Thoughts (Astro blog)

Static blog at https://hologramthoughts.com (Cloudflare Pages project `hologramthoughts`). ~300 Markdown posts, 2006–2026 (spiritual, philosophical, creative, AI governance, dharma, fatherhood, code), migrated from WordPress. Dawn and Dusk reading themes with a build-time curator persona, **Muse** (Machine Underground Synthesis Editor). Author is **Matthew Williamson**: never truncate to "Matt Williams".

Three faces: the reader UX; the Muse editorial layer (themes, blurbs, syntheses, related-post rationale, all generated locally and committed as static JSON); and an agent-readable layer (Markdown for every post).

## Before you start

`git fetch && git status -sb`. If behind and clean, `git pull --ff-only`. If diverged or dirty, ask the user. `main` only, direct commits, no PRs; force-push only with `--force-with-lease` when matching prod.

## Stack

Astro 7 (static SSG; Markdown stays on the remark/rehype pipeline via `unified()`), Svelte 5 islands, Tailwind 4 (`@tailwindcss/vite`) + custom tokens, Vitest. Content in `src/content/blog/` (Zod schema `src/content.config.ts`). Pages Function `functions/_middleware.ts`. Build-time LLM: Workers AI via a local relay Worker (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`, embeddings `@cf/baai/bge-base-en-v1.5`). Fonts: Spectral / Newsreader / Inter Tight / JetBrains Mono. No secrets (relay uses `wrangler login` OAuth).

## Commands

```sh
npm run dev            # astro dev (localhost:4321)
npm test               # vitest run
npm run check:functions # regenerate Function types, then type-check functions/
npm run build          # astro build → dist/
npm run preview        # astro preview
npx wrangler pages dev # serve dist/ with middleware, _headers, _routes.json, _redirects
npm run render:og      # public/og-image.svg → .png
npm run render:icons   # favicon/touch/manifest PNGs

# Deploy (direct to prod, only with the user's explicit go-ahead)
npm run build && npx wrangler pages deploy ./dist --project-name=hologramthoughts --branch=main
```

**Pushing does not deploy**: the Pages project has no Git integration; deploys are direct uploads. Cloudflare Web Analytics is injected at the edge: never add a beacon snippet. The Function runs only on paths in `public/_routes.json`: update it when middleware handles a new path. If `npx`/`node` are missing, `export PATH="/opt/homebrew/bin:$PATH"`.

## Muse pipeline (build-time only)

Muse has no chat surface, runtime Worker, or endpoint. Visitors hit zero LLM endpoints. Everything is generated locally, hand-reviewed, committed.

- Persona: `src/data/muse-soul.md` (verbatim from the author, **do not edit** without instruction), `src/data/matthew-bio.md` (derived, hand-reviewed, ships verbatim), `src/data/muse-build-prompts.md` (reference; real prompts are inline in `scripts/0*.ts`), `src/data/muse-picks.yaml` (hand-edited homepage picks: `stories` incl. `series:` groups, `latest`, `threads`, `start_here`, `featured_note`; empty = defaults; schema read in `src/pages/index.astro`; no LLM needed).
- Output in `src/content/themes/`: `taxonomy.json` (`{ generatedAt, themes: [...] }`, 26 curated themes with `blurb`, `synthesis`, `postCount`) and one sidecar per post `<slug>.json` = `{ slug, themeIds, related: [{ slug, rationale }] ×3 }`.

**Relay:** terminal 1 `npm run muse:relay` (`scripts/relay-worker/`, `wrangler dev` on :8787, hits real Workers AI, never deployed). Client `scripts/lib/llm.ts` (`chat()`, `embed()`, retries 5xx because wrangler dev restarts mid-request; stringifies Llama's JSON-mode object `response`). Env overrides: `MUSE_RELAY_URL`, `MUSE_MODEL`, `MUSE_EMBED_MODEL`.

| Script | Stage | Notes |
|---|---|---|
| `build:tag` | 01 tag posts → `.cache/proposed-tags.json` | resumes; `-- --limit=5` smoke |
| `build:canonicalize` | 02 raw taxonomy + sidecars | **DESTRUCTIVE** |
| `build:consolidate` | 02b merge to ~26 themes | **DESTRUCTIVE**; not in `build:muse` |
| `build:bio` | 03 → `matthew-bio.md` | review before commit |
| `build:blurbs` | 04 blurb + synthesis | `--force-blurbs`, `--force-synthesis`, `--only=<id>` |
| `build:embed` | 05 → `.cache/embeddings.json` | safe (cache only) |
| `build:related` | 06 cosine top-3 into sidecars | **DESTRUCTIVE** |
| `build:rationale` | 07 rationale for empty pairs | idempotent; `--force` rewrites all |
| `build:muse` / `build:muse:force` | full pipeline | guarded / intentional from-scratch rebuild |

Destructive stages wipe the curated taxonomy and ~850 hand-reviewed rationales. They are guarded by `scripts/lib/guard.ts` (abort unless `--force`). Recovery: `git restore src/content/themes/`.

**Hand-review gates (do not skip):** after 01+02 (taxonomy + sample sidecars), after 02b, after 03 (correct/redact bio), after 04 (read every blurb/synthesis; fix "Matthew explores X"), after 07 (spot-check 10 rationales), and a full local preview before deploy.

**Voice rules** (in script prompts): plain prose; name specific things; never narrate retrieval; no affirmation openers; max one em-dash; no single-word italics; no performed enthusiasm. Blurbs never open with "Matthew explores/writes about", "exploration", "intersection", "delve", "journey". Rationale (≤16 words) opens with a concrete verb ("Picks up", "Complicates", "Reverses"…), never "Explores/Discusses/Continues/Examines".

### Adding a post (incremental — never run the destructive stages)

1. Add `src/content/blog/YYYY-MM-DD-<slug>.md` with frontmatter (`title`, `pubDate` required; optional `slug`, `categories`, `tags`, `series`/`seriesOrder`, `contentType`, `draft`). Remark plugins add `description`/`readingTime`/`wordCount`/`complexity`.
2. Relay running → `npm run build:tag` (new posts only; novel raw tags won't map, so assign themeIds by hand).
3. `npm run build:embed`.
4. Hand-write `src/content/themes/<slug>.json` with `themeIds` from the 26 themes and 3 `related` (cosine top-3 or hand-picked), `rationale: ''`.
5. `npm run build:rationale` (fills only empty pairs); recompute every theme's `postCount` from the sidecars (don't hand-edit); spot-check.
6. Optionally re-run 04 so syntheses mention the post. Build, preview, deploy with approval.

## Key files

- `src/layouts/Layout.astro` — root shell: head/meta/OG/JSON-LD, mounts `CircuitSubstrate`, `SiteHeader`, `SiteFooter`, `ThemeDrawer`, `CommandPalette`. Props `reading`, `noindex`, `signal`. (`BlogPostLayout.astro` is legacy/unused.)
- `src/pages/` — `index.astro` (paired excerpts around interactive ArchiveSky, Latest writing, optional start-here row, year chart, `MuseHighlight`, `ThreadLines`), `blog/[slug].astro` (the real post template), `archive/[...page].astro` (single page + `?type=&cat=&year=&length=&q=` filters), `themes/`, `categories/`, `search.astro` + `search-index.json.ts` (palette) + `search-full.json.ts` (full text), `og/[slug].png.ts`, `og/themes/[id].png.ts`, `llms.txt.ts`, `llms-full.txt.ts`, `agent-index.md.ts`, `rss.xml.js`, `random.astro`, `404.astro`.
- `src/components/` — `CommandPalette.svelte` (⌘K / Ctrl-K / `/`, ranks via `src/utils/palette-rank.ts`), `ThemeDrawer.svelte` (opens on `.theme-chip` clicks, reads `/themes/reverse-index.json` + `/themes/post-meta.json`), `RelatedPosts`, `MuseHighlight`, `ThreadLines`, `PageHeader` (the one compact index-page opener), `PostRow`, `PostCard`, `TableOfContents` (3+ headings; rail ≥1180px, inline below).
- `src/utils/posts.ts` — `publishedPosts()`, `urlOf()`, `routeSlug()`, `sidecarFor()`, `themeIdsFor()`, `slugIndex()`: use these, don't redo the slug dance. Categories: `src/utils/categories.ts` (single table of five). OG cards: `src/utils/og.ts` (resvg + fonts in `scripts/og-fonts/`, cached in `.cache/og/`; bump `TEMPLATE_VERSION` on renderer changes).
- `src/pages/blog/[slug]/index.md.ts` — writes `dist/blog/<slug>/index.md`. `functions/_middleware.ts` serves it for `Accept: text/markdown` or `?format=md`.
- `src/integrations/emit-theme-index.ts` — writes theme JSON and `dist/_redirects`: `KILLED_SLUGS` (→ /404, wins over stale edge cache) plus legacy filename→frontmatter-slug 301s.

## Design rules

Use the project [Antialgorithm skill](.agents/skills/antialgorithm/SKILL.md) for open creative decisions. For layout work, read its visual guide. Start with the writing and publication history. Keep the design and accessibility rules below. Skill source [mankidev/antialgorithm](https://github.com/mankidev/antialgorithm/tree/c40b60225b07eae3b720c716f393820caae36bd6).

- Dawn (default) and Dusk use Crossing Into colors. Keep `data-theme`, pre-paint selection, reading settings and footer switches in sync. Print has its own palette.
- Depth from material, not motion: decoration is static, at most one or two things animate per view, no decorative infinite loops outside the homepage hero. Surfaces: page / `.tile` / `.panel`|`.glass` (chrome only, never nested) / `.console`. `.lift` for hover elevation.
- Use tokens from `src/styles/tokens.css` (incl. fluid `--step-*`, `--space-*`); never hardcode hex. Syntax-highlight colors (amber numbers, `categoryColor()` hues) go via inline `style="color: var(--…)"` because unlayered `global.css` rules beat Tailwind utilities.
- Carets blink briefly then hold; nothing blinks forever. Honor `prefers-reduced-motion` everywhere.
- Banned: old solarpunk tokens (`--color-moss*`, `--color-sun*`, `--color-sky*`, `--color-bone*`), `dharma://` / PS1 mysticism framing, `@apply` of custom classes (Tailwind 4 forbids it; expand literally).

## Gotchas

- **Three slugs:** `data.slug` (frontmatter, may be missing or malformed `slug: >-`), `p.id` (Astro route: frontmatter slug, else slugified filename), `idBase(p)` (filename without extension). Sidecars key on `data.slug ?? filename`. Routes use `p.id`. Any sidecar lookup must index all three keys (`slugIndex()`). Posts with empty frontmatter slug keep date-prefixed URLs.
- **Never wrap a processed `<script>` in `{cond && (...)}`**: Astro 5 mis-emitted them. Layout scripts are unconditional and key off page content.
- **No `ClientRouter` / view transitions**: served homepage HTML at blog URLs. Don't re-enable without fixing that and script re-binding.
- **Deleted posts stay cached at the edge**: add the slug to `KILLED_SLUGS`.
- **Raw HTML is an XSS sink.** The only sanctioned `set:html` is `src/pages/themes/[id].astro` rendering synthesis via `renderSynthesis()` (`src/utils/sanitize-synthesis.ts`, escapes everything, allow-lists same-site links; tests in `tests/sanitize-synthesis.test.ts`). Never `set:html`/`{@html}` Muse, LLM, or frontmatter content.
- **`_redirects` slugs are validated** (`isSafeSlug`, `^[A-Za-z0-9._~-]+$`); don't loosen it. Skipped slugs log a `console.warn`.
- **No runtime LLM calls** in the deployed site.
- zsh doesn't treat `#` as a comment interactively; strip comments from pasted commands.

## SEO / AEO (keep working)

Per-post title, canonical, `metaDescription()` (sentence-cut), `article:*` meta, per-post OG card. JSON-LD (`WebSite` + `Person`; `BlogPosting` + `BreadcrumbList` on posts; `Blog`; `CollectionPage`). Sitemap with `lastmod` (excludes `/og/`, `/404/`, `/random/`). `/llms.txt`, `/llms-full.txt`, `/agent-index.md`, per-post `index.md`, RSS with `dc:creator`. `robots.txt` welcomes AI crawlers; never disallow `/og/` (Twitterbot needs it). Check Markdown serving with `curl -H "Accept: text/markdown" https://hologramthoughts.com/blog/<slug>/`.


## Handoff · December 2026

Keep the author and writing prominent. The homepage pairs Spectral typography with Dawn and Dusk colors. The terminal survives in navigation and search. Each ArchiveSky star opens a preview of one published post. Keep pointer, keyboard, and shuffle controls working when changing the illustration.

- The current editorial pairing connects “Buddhist Robots” (2006) with “Quiet Things” (2026). Change `pair` in `src/data/muse-picks.yaml` to rotate it. Use two exact body excerpts. Both excerpts hide if either stops matching. Stars run oldest to newest from left to right, mixing elapsed time with publication order. Nonempty `start_here` picks take precedence.
- Archive filters combine year, reading time (`short`, `medium`, `long`), type, category, and text. Check shared URLs and clearing filters on mobile.
- Brand sources live in `public/favicon.svg` and `public/og-image.svg`. Run both render scripts, commit PNGs, and bump `?v=sky1` in Layout and the manifest when changing artwork. Individual post and theme cards use a separate renderer.
- Before another release, check that every star resolves to a built page, preview narrow and desktop layouts, and obtain fresh deployment approval.
