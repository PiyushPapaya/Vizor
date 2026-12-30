If the table is tidy, this takes a few clicks. The interesting part is what happens when it is not.

## The short way

1. [Open Vizor](/app) and drop in the file. Copying the cells works too.
2. Check the suggested chart type.
3. Write a title that says what can be seen.
4. Under “Export”, pick the shape and copy or download the image.

## A table that works right away

| City | 2024 | 2025 |
| --- | --- | --- |
| Berlin | 128 | 141 |
| Munich | 97 | 103 |

One header row, labels on the left, only numbers to the right of them.

## What often goes wrong with CSV files

**Everything ends up in one column.** German Excel separates with semicolons, many other programs with commas. Vizor detects both. If it guesses wrong, change the separator in the preview.

**1.234 becomes 1.234.** In German that is one thousand two hundred and thirty-four, in English a little more than one. If the column does not make clear which is meant, Vizor asks you to check the number format.

**Umlauts look strange.** Older Excel versions do not save CSV as UTF-8. Vizor tries the older Western European encoding as well. If letters are still wrong, save the file as “CSV UTF-8” or open the Excel file directly.

**There is a total at the bottom.** It would become the tallest column. Remove that row in the table view.

**Values are missing.** An empty cell is not a zero. Vizor shows a gap, and you decide whether it should be filled.

## Next time

Paste the new table into the open project and choose “Replace the numbers only”. Title, colours and size stay as they are.
