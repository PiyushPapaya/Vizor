# Vizor

Table in, finished chart out, nothing uploaded. Product rules are in `PRODUCT.md`, design rules in `DESIGN.md`. Read both before changing UI.

## Check
- Tests: `npm test`, one file: `npx vitest run src/lib/__tests__/table-import.test.ts`
- Types: `npx tsc -p tsconfig.app.json --noEmit` (`npm run build` does not check types)
- Lint: `npx eslint <changed files>`. The whole repo had 30 old errors on 2027-01-01, don't add new ones and don't fix them along the way.
- Charts or UI: look at it in light and dark, and export once.

## Gotchas
- Never change a number silently. Unreadable values stay a gap and are named.
- The colour scheme `default` and the share link format are used by stored charts and old links. Don't change them.
- Every text exists in German and English, `locales.test.ts` checks it.
- No invented user numbers, ratings or quotes.
