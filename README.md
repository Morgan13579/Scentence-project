# SCENTence

When scent meets sentence: an interactive English–Traditional Chinese fragrance corpus, built from the supplied 500-entry workbook.

## Open the website

Open `index.html` directly in a modern browser, or run `python3 -m http.server 8000` from this folder and visit `http://localhost:8000`. The site is static HTML/CSS/JavaScript, needs no database, API key, npm dependencies, or CDN, and works offline. Use the language button for English / 繁體中文.

## Explore

- Keyword search covers English/Chinese terms and contexts, fragrance, brand and entry ID.
- Global filters: word class, six categories, finer subcategories, human_checked, brand, and review/pilot sample.
- Word cloud: exact key-term entry frequency, English or Chinese; up to 70 terms in a packed, rounded layout. Top Freq selects frequent terms; Random samples the filtered vocabulary and reshuffles on each click. Both modes retain actual frequencies, language switching, URL state and click-to-search.
- Translation network: exact bilingual key-term pair counts, adjustable top-term and minimum-count controls, zoom, pan, draggable/pinned nodes, clickable words and edges.
- Adjective–noun heatmap: conservative prenominal links extracted from the supplied English excerpts. A cell counts distinct context–pair instances. Select a cell to filter all views and read English and Chinese side by side. Search for wisteria to explore sweet wisteria / powdery heliotrope.
- Search grid: original bilingual excerpts and compact source hyperlinks, sorting, pagination and filtered CSV download.
- URL state includes language, view, query, filters, selected word/pair, chart controls, sort and page. Copy this view or use browser back/forward.
- Bilingual codebook includes definitions, rules, positive/negative examples, boundary cases, theory references, and a revision record.

## Human review: completed

`data/human-review-50.csv` records the 50 entries sampled without replacement using Python `random.Random(20261209).sample` from stable IDs SC0001–SC0500. The original selection is retained in `data/review-selection.json`.

On 2026-12-09, the corpus owner confirmed that all 50 sampled entries were human checked and correct: **0 errors found, 0 corrections required**. Exactly these 50 entries now have `human_checked: "yes"`; the other 450 remain `"no"`. The completed CSV, review page and all chart filters reflect this result. The date records the owner's confirmation, not a source retrieval date.

The owner's decisions are persisted in `data/reviews.json` and survive rebuilding. The original workbook and source wording remain unchanged. No website visitor can mark additional entries verified.

A separate reproducible 25-entry pilot uses seed 20261208. The initial codebook is an automated draft; the owner must assess the pilot, rewrite the definitions in their own words and approve the categories. A code review of this pilot caught substring matching of “icy” inside “spicy”; the rule now uses token boundaries. This is an automated classification correction, not a human source-verification claim.

## Data and provenance

`SCENTence-corpus.xlsx` is the original source. `data/corpus.json` is the machine-readable derived dataset; `data/corpus.js` is the identical payload bundled for offline browser use. Original English and Chinese fields are retained, with stable IDs and workbook row references. There are 500 entries, 4 brands, 149 distinct product/excerpt/source contexts, no exact duplicate input rows, and no rejected rows.

Collection dates and the original corpus sampling procedure were not supplied. They remain null/unknown. The import date is 2026-12-09, which is not represented as a source retrieval date. This dataset is an import of all provided rows, not a newly sampled web corpus. Source URLs are preserved; the owner confirmed the 50 sampled entries correct; source checks for the other 450 and reuse terms remain outstanding. The owner must confirm these before public publication. The corpus is brand/product-specific and should not be presented as representative of all fragrance language.

The six primary categories are three noun classes (flowers; edible ingredients; materials/accords) and three adjective classes (scent/taste; texture/intensity; character/imagery). Subcategories add the requested detail. Classification rules and adjective–noun extraction are provisional; the heatmap does not claim comprehensive syntactic parsing or automatically label Chinese translations of individual extracted modifiers. Some excerpts omit terms or shorten the full text; retain and verify them rather than inventing replacements.

Counts are deliberately distinguished: the cloud and network count entries; heatmap cells count distinct context–adjective–noun instances among the filtered rows. One context can contribute several relationships. In noun mode only relationships attached to selected noun rows appear; in adjective mode only those attached to selected adjective rows appear. Charts show their display limits; the exported grid always contains all filtered rows. Controls for number of nodes/axis terms only change chart display, not corpus filters.

## Rebuild and test

Python 3 with `pip install -r requirements.txt` is needed only to regenerate data:

```sh
python3 scripts/build_data.py
node --test tests/*.test.mjs
```

The builder preserves workbook values, validates required fields, assigns stable IDs, exports the datasets and review handoff, and records the workbook SHA-256. If reordering/replacing workbook rows in the future, migrate IDs/review decisions first; IDs currently correspond to original row order. Rebuilding regenerates the review CSV, so save the completed human review separately before doing so.

## GitHub Pages

When the owner is ready to publish, commit and push the site files and data to `main`; then select **Settings → Pages → Deploy from a branch → main → /(root)**. `.nojekyll` is included and asset paths are relative, including under `/Scentence-project/`. Expected address after a successful deployment: `https://morgan13579.github.io/Scentence-project/`. This README does not assert that deployment has happened.

## Deferred at the owner's request

The learning report and AI Use Declaration have not been written. The 50-entry human review is complete. The owner's codebook rewrite, collection-date/sampling clarification, rights verification and GitHub Pages publication remain completion tasks. The technical explorer is available now without representing those tasks as complete.

## Design and theory references

The network interaction takes inspiration from [CUHK NV Atlas](https://nvatlas.tra.cuhk.edu.hk/network.html). The implementation, styling and botanical illustration are original to this site. Codebook references: [Jędrzejowski & Staniewski, olfactory expression](https://benjamins.com/catalog/tsl.131.01jed) and [Winter, Sensory Linguistics, chapter 7](https://pure-oai.bham.ac.uk/ws/files/54290802/bwinter_sensory_linguistics_final.pdf). The six-category taxonomy is a project-specific analytical choice, not a taxonomy attributed to those publications.

## Network update · 10 December 2026

The second visualization now uses a deterministic force-directed spring layout inspired by the clustered relationships in NV Atlas. Shared Chinese translations are single amber nodes linking multiple English terms; no artificial edges are added. English nodes are larger, and node size and link thickness encode entry frequency. Hover/focus highlights neighbors. Zoom, pan, pin-by-drag, reset, expansion, top English term count, maximum translations per term and minimum link count are available. Corpus filters still apply before display limits. Clicking words searches; clicking links opens the exact pair’s source contexts. Existing URLs with a term filter intentionally show only that subset; reset corpus filters for the full network.

The network UI describes bilingual relationships without assuming a translation direction. Its panel uses the same light background, green/purple language colors, muted gold shared-term accents and dark labels as the rest of SCENTence. English-term limits are display controls, not a claim about source/target direction.

## Top pairs control

The network now ranks bilingual pairs by their entry counts and displays the top N qualifying pairs after the corpus and minimum-count filters. There is no per-English-term Chinese-link cap. The slider spans all 326 distinct corpus pairs; the default is 60% (196 pairs). The URL uses `topPairs`; obsolete `top` and `trans` parameters are ignored because they represented different controls. A filtered corpus may contain fewer pairs than the selected limit.

## Sankey visualization

Bilingual pair ribbons use the same exact EN–TC pair counts as the network. A uniform scale maps entry counts to ribbon thickness; node totals equal visible incident ribbons. The default shows 24 most frequent pairs, with 12/24/48/all controls. Global filters apply first. The caption reports visible pairs and represented entries separately from the full filtered corpus. Click nodes for linked search, ribbons for the exact bilingual context. Controls persist in the URL as `sankeyLimit`.
