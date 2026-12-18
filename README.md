# AI and Environmental impact

AI Resources Report is a static interactive comparison of AI lifecycle estimates, UK dietary footprints, and water delivered at US household fixtures. Each scenario shows its assumptions, arithmetic and source notes. Browser exports include CSV results and JSON with input data, evidence and a supplementary Crossref index. No personal inputs leave the browser.

## Reproduce the site

Use Node 22 or newer and run `npm ci`, `npm test` and `npm run dev`. For browser checks, install Playwright Chromium with `npx playwright install chromium` or set the CHROME environment variable to a local Chromium executable. Run `node test/browser.js`. Set URL to run against a deployed site.

The public directory is served directly. The Cloudflare Worker is named airesourcesreport. Run `npm run deploy` in an authenticated Wrangler session. Publish the same files to GitHub Pages with `git subtree push --prefix public origin gh-pages`.

## Research scope

The snapshot closes on December 17, 2026. This is a curated review, not a systematic review. The source notes distinguish documented relationships from editorial judgments. No independent audit was performed. OpenAI Codex assisted with the report. The opening chart shows annual water totals for 10 and 1,000 queries per day alongside a high-meat diet. It uses the neutral filter and the historical GPT-3 US average, with training allocated over an estimated 150 billion lifetime queries. The chart offers 30B and 400B sensitivity tests. The model and lifetime assumption are editable. No entry has a complete cradle-to-grave inventory. The AI-favorable, neutral and AI-critical filters restrict resource studies by editorial assessment. Secondary articles may reuse estimates from other groups. See the limitations section on the site. The method panel and input controls explain alternatives. Direct cooling, electricity, food production and household flows have distinct boundaries. Do not combine them into a total.

- [Lifetime estimate](public/lifetime.js) derives the shared default from reported weekly messages and users, relative session shares, release dates and a 75% routing assumption. The unweighted mean of the two labs is 148.43 billion messages per default release, rounded to 150 billion. Applying modern consumer usage to historical GPT-3 is hypothetical. The source filter leaves this assumption fixed. The JSON export includes the inputs, steps and limitations.
- [Calculator](public/model.js) contains the study inputs and formulas. Missing metrics use null.
- [Evidence](public/sources.js) contains primary links and qualitative assessments. No estimate is adjusted by its assessment.
- [Crossref search](harvest.py) records the queries, title filters, date range and normalization. Nine searches with 200 hits each returned 240 distinct candidate titles after automated filtering. Further title screening kept 134 records in [the DOI list](screened-dois.json). They are discovery metadata only. Index refreshes require all selected records to be present because rankings can change.
- [Browser code](public/app.js) renders the calculations, sensitivity comparisons, assumptions and downloads.

The landscape and object illustrations are AI-generated. Fonts are DM Sans and Source Serif 4. Lucide icons and font licenses are included in the public directory. Motion uses the frontend taste skill.
