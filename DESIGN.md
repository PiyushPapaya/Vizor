# Design

Vizor looks like the page its charts end up on: white paper on a cool grey desk, dark ink, one deep petrol for actions. The charts bring the colour. Everything else stays quiet.

## Colour

Defined as HSL tokens in `src/index.css`, used through Tailwind names.

| Role | Light | Dark | Use |
|---|---|---|---|
| `background` | cool grey | blue-black | The desk |
| `card` | white | dark slate | Paper: chart, panels, dialogs |
| `foreground` | ink `#0B1D23` | near white | Text |
| `muted-foreground` | grey petrol | light grey | Secondary text, at least 4.5:1 |
| `primary` | petrol | light teal | Actions and current selection only |
| `warning` | brown | amber | Gaps and doubtful data |

Light is the default, dark follows the system. The class `.light` or `.dark` on any element switches the tokens inside it; exports rely on that.

Chart colours live in `CHART_COLORS` (`src/types/chart.ts`) and are assigned in order, never by rank. The set was checked for colour vision deficiency on both backgrounds. Series are always named as well, in the legend or beside the mark.

## Type

- **Barlow Semi Condensed** 600 for headings on pages. Not inside charts or controls.
- **Inter Variable** for everything else. Tabular numerals in tables and figures.
- Reading width 65 to 75 characters. Headings at most 4.5rem.

Both fonts are served from the site itself.

## Layout

- Hairlines and spacing separate things. Shadow (`shadow-sheet`) only marks paper.
- Radius 8px for sheets, 6px for controls.
- The landing page shows the working tool instead of pictures of it.
- App: settings left, chart right. On a phone the chart stays on top and the settings scroll below.

## Charts

- Columns, bars and areas start at zero. Lines may not.
- Missing values are gaps, never zero.
- Title, subtitle and source are part of the image.
- One value axis. Few grid lines, quieter than the data.

## Not used

Gradients on text or buttons, glass, glows, emoji as icons, small capitals above headings, grids of icon cards, coloured edges on boxes, invented numbers or quotes.

## Words

German uses "Sie" or the infinitive. Say what happens, name what went wrong and what helps. Every text exists in both languages; a test checks this.
