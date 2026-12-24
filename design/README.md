# Design sources

- **The design canvas**: [Tuhfa app design](https://claude.ai/artifact/QV2sZEYmgcLqtx1EnwByLi). Every screen in both languages, at night and on the web, with the colours, type, icons and the reasons behind them. It is private to its owner until they share it. [docs/specs/SCREENS.md](../docs/specs/SCREENS.md) says which screen follows which board.
- **`canvas/`**: the boards of that canvas, as code. `node design/canvas/make.mjs --here` writes them all into `design/canvas/out`, to open in a browser. The boards about being open take their words, points and goals from the app. Changes made by hand on the canvas are not here: read those first.
- **`art/`**: the pictures of the app, as code. `node design/art/draw.cjs coffee` draws one again into `mobile/assets/art`.
- **`map/`**: how the coast of Qatar was made from OpenStreetMap. The script says how to run it.
- **The architecture**: `node design/architecture.mjs` draws `docs/architecture.png` and its night version. It counts the functions, the promises and the names in the code. The same drawing, with every box and arrow to move by hand, is [a canvas](https://claude.ai/artifact/WYNt3YTXhQGJoifvGR2UEw), private to its owner like the first one.
- **The film in the README**: `npm run film` makes `docs/tour.gif` again, in about five minutes. [The script](tour.cjs) opens the real website and the real backend for seven people, lets them do things, and puts their screens on a stage. The list of chapters at its top is the place to change the words. [clock.cjs](clock.cjs) moves the clock, so it is always ten past six on an evening in Qatar. It needs Chrome, ffmpeg and gifsicle.
- **The pictures in the README**: with `npm run local` running, `node design/overview.cjs` takes the first one again. The one of the phone apps is made from what `npm run test:phones` leaves: `node design/phones.cjs`.
- The app icon is `mobile/assets/icon.svg`. `python3 scripts/build-icons.py` makes every size.

All drawings were made for this project. The fonts and the coast have licences: [mobile/assets/README.md](../mobile/assets/README.md).
