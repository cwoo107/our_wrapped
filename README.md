# Reading Wrapped

Turn a Goodreads library export into a tap-through story of your reading year, then share it.

- **The story.** Thirteen animated scenes: the count, pages stacked to scale, the year's rhythm, favorites, ratings, hot takes, publication timeline, authors, genres, awards, a reader's library card, and closing credits.
- **The summary.** Three share posters (PNG export), a share link, the complete shelf month by month, and charts.
- **Duet.** Compare two readers' years: match score, shared books, face-off, and a book each should borrow.
- **Private by design.** The export is parsed in the browser and never uploaded. If cover lookup is on, only ISBNs, titles and authors are sent to Open Library. Share links carry the year's data in the URL itself; nothing is stored on a server.

## Getting your export

Goodreads → My Books → Import and export → Export Library, or go straight to <https://www.goodreads.com/review/import>. Drop the CSV on the landing page.

## Development

Requires Node 20+.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # engine tests (vitest)
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
```

Useful URLs while developing:

| URL | What it opens |
|---|---|
| `/?fixture` | The story on a built-in 41-book reader |
| `/?fixture=tiny` / `=huge` / `=theo` | 3 books, 250 books, a second reader |
| `&scene=<id>&hold` | Start on one scene with auto-advance off |
| `&view=summary` / `&view=duet&pair` | Jump to the summary page or the duet |

Scene ids: `intro`, `count`, `pages`, `rhythm`, `favorites`, `ratings`, `hot-takes`, `time-machine`, `authors`, `genres`, `superlatives`, `archetype`, `finale`.

`node scripts/shot.mjs <url> <out.png> --size 390x844 --at 600,2000,5000` takes headless-Chrome screenshots for checking layouts.

## Layout

```
src/lib/      data engine: CSV parsing, stats, genres, archetypes, Open Library lookup, share links, duet
src/kit/      shared components: covers, spines, kinetic type, count-up, scene frame
src/story/    story player and the thirteen scenes (order, colors and durations in scenes/index.ts)
src/summary/  summary page, posters, image export
src/duet/     two-reader mode
src/app/      landing, upload, setup, app state
src/dev/      fixtures behind ?fixture
public/demo/  the two demo libraries (Margot and Theo)
public/covers/ bundled cover images for the demo, so it never depends on Open Library's rate limit
legacy/       the original 2025 version, kept for reference
```

Everything the UI renders comes from one JSON object, `Wrapped`, defined in `src/lib/types.ts`.

## Deploying to Netlify

`netlify.toml` is configured: build command `npm run build`, publish directory `dist`. Connect the repo in Netlify, or run `netlify deploy --prod` after a build.

## Credits

Cover images and book metadata come from [Open Library](https://openlibrary.org). Fonts: Fraunces, Instrument Sans, JetBrains Mono.
