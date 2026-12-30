<div align="center">

# Vizor

### From your table to a finished chart. Without uploading it.

[**Open Vizor**](https://getvizor.vercel.app) · [Guide](https://getvizor.vercel.app/docs) · [Report an issue](https://github.com/PiyushPapaya/Vizor/issues)

</div>

---

Paste cells from Excel, Google Sheets or LibreOffice, pick a chart, and take it away as an image for your report or slide. No account. Tables are read in the browser and not sent to a server.

## What it does

- **Reads real tables.** CSV, TSV, Excel, ODS, JSON or pasted cells. German and English number formats, currency signs, semicolon files, headings above the table. Anything unreadable stays a visible gap and is named before the chart is drawn.
- **14 chart types.** Column, bar, column with line, radar, line, area, waterfall, pie, donut, treemap, funnel, radial bar, scatter and bubble, with a suggestion that fits the data.
- **Finished pictures.** Title, subtitle, unit and source belong to the image. Export as PNG, SVG or PDF, light, dark or transparent, or copy it to the clipboard.
- **New numbers, same look.** Paste next month's table and keep title, colours and settings.
- **Sharing without a server.** The link itself contains the chart.
- **Undo for everything**, autosave in the browser, earlier versions, projects as files.
- German and English, light and dark, usable by keyboard, installable and usable offline.

## Run it locally

```bash
git clone https://github.com/PiyushPapaya/Vizor.git
cd Vizor
npm install
npm run dev        # http://localhost:8080
```

```bash
npm run build      # production build
npm run preview    # serve the production build
npm test           # unit tests (Vitest)
npm run lint       # ESLint
```

## How it is built

React 18, TypeScript, Vite, Tailwind CSS, Radix UI and Recharts. SheetJS reads spreadsheets, jsPDF writes PDFs.

| Path | What is there |
|---|---|
| `src/lib/table-import.ts` | Reading and interpreting tables |
| `src/components/charts/ChartRenderer.tsx` | All chart types |
| `src/lib/chart-export.ts` | SVG, PNG and PDF export |
| `src/pages/Index.tsx` | The app |
| `src/pages/Landing.tsx` | The home page |
| `src/locales`, `src/content` | Texts in German and English |

Product decisions are in [`PRODUCT.md`](PRODUCT.md), design rules in [`DESIGN.md`](DESIGN.md).

## Contributing

1. Fork the repo and create a branch
2. Make your change and keep to the existing style
3. Run `npm run lint` and `npm test`
4. Open a pull request

## License

MIT, see [`LICENSE`](LICENSE).
