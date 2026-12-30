# Design

Vizor looks like a precise modern tool: white canvas, near-black ink, thin lines, one blue for what is selected. The charts bring the colour. The one loud element is the row of large columns on the landing page, drawn from the table in the demo and coloured like the logo.

## Colour

Defined as HSL tokens in `src/index.css`, used through Tailwind names.

| Role | Light | Dark | Use |
|---|---|---|---|
| `background` | very light grey | near black | Area behind the panels in the app |
| `card` | white | dark grey | Pages, chart, panels, dialogs |
| `foreground` | ink | near white | Text and the main button |
| `muted-foreground` | grey | light grey | Secondary text, at least 4.5:1 |
| `primary` | blue | light blue | Selection, links, switches. Not the main button |
| `border` / `input` | light / medium grey | | Dividers and buttons / edges of form fields, at least 3:1 |
| `warning` | brown | amber | Gaps and doubtful data |

Light is the default, dark follows the system. The class `.light` or `.dark` on any element switches the tokens inside it; exports rely on that.

Chart colours live in `COLOR_SCHEMES` (`src/types/chart.ts`) and are assigned in order, never by rank. New charts use `modern`, checked for colour vision deficiency on both backgrounds. `default` is the older set: stored charts and links that name no palette rely on it, so it must not change. The look of new charts is `NEW_CHART_STYLE`. Series are always named as well, in the legend or beside the mark.

## Type

- **Geist Variable** for the interface. Headings 600 with tight tracking (-0.03 to -0.04em), at most 5rem.
- **Inter Variable** (`font-chart`) inside charts only, because exported pictures embed it.
- Tabular numerals in tables and figures. Reading width 65 to 75 characters.

Both fonts are served from the site itself.

## Layout

- Hairlines and spacing separate things. `shadow-sheet` marks panels, `shadow-float` what lies on top.
- Radius 16px for large panels, 12px for cards, 8px for buttons.
- Places to paste a table are ruled like a sheet (`.ruled`).
- Chart types are chosen by drawing (`ChartGlyph`), suggestions, examples and projects by a preview (`ChartThumb`).
- The landing page shows the working tool instead of pictures of it.
- App: settings left, chart right. On a phone the chart stays on top and the settings scroll below.
- The chart lies on the desk as the page that will be exported, in the chosen format. Texts and colours are changed in it.
- Common settings first, the rest behind one button. No tile stands alone in its row.

## Charts

- Columns, bars and areas start at zero. Lines may not.
- Missing values are gaps, never zero.
- Title, subtitle and source are part of the image.
- One value axis. Few grid lines, quieter than the data. The axis ends just above the highest value, and columns have a largest width.

## Not used

Gradients on text or buttons (only the landing page columns have one), glass, glows, emoji as icons, small capitals above headings, grids of icon cards, coloured edges on boxes, invented numbers or quotes.

## Words

German uses "Sie" or the infinitive. Say what happens, name what went wrong and what helps. Every text exists in both languages; a test checks this.
