# Glyph Archive

A static, responsive Unicode glyph atlas and memory game for the Legacy Computing blocks.

## Run locally

Open `index.html` in a browser, or serve this folder with any static file server. The font is local; the optional interface fonts use Google Fonts with system fallbacks.

## Typeface

`assets/fonts/pseudographica-legacy.woff2` is a subset of BabelStone Pseudographica 16.0.0 with the assigned glyphs from Symbols for Legacy Computing Supplement (`U+1CC00–U+1CEB3`) and Symbols for Legacy Computing (`U+1FB00–U+1FBF9`). Its font family is renamed to **Linkr Legacy Computing** in accordance with the SIL Open Font License reserved-name requirements. License text is in `assets/fonts/OFL.txt`.

The page also tries the [official BabelStone Pseudographica TTF](https://www.babelstone.co.uk/Fonts/Download/BabelStonePseudographica.ttf) first. If that remote file is unavailable, the locally bundled subset keeps the two glyph blocks rendering.