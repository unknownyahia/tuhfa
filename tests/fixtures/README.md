# What the tests are fed with

| File | What it is | Where it comes from |
| --- | --- | --- |
| `search-corpus.json` | What people type and what it has to mean | written here. Add a line whenever a real search goes wrong |
| `places-in-qatar.csv` | 4,064 real cafes, restaurants, parks and museums | open data, see below. For measuring only: nothing in it is ever shown in the app |
| `search-questions.json` | The questions for `npm run measure -- search`, fixed on 23 December 2026 | 84 neighbourhoods from open data, general words written here |

## The open data

`places-in-qatar.csv` is made from the places of the [Overture Maps Foundation](https://docs.overturemaps.org/guides/places) as they were in December 2026: Meta and Microsoft ([CDLA-Permissive-2.0](https://cdla.dev/permissive-2-0/)), Foursquare ([Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0)) and AllThePlaces ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)). We kept leisure places with a name, split names that hold both languages, and rounded the positions.

The neighbourhoods come from Overture's divisions, which are made from OpenStreetMap: © OpenStreetMap contributors, [ODbL](https://opendatacommons.org/licenses/odbl/).

**Why not publish these places?** We tried them as a check on our own 24: of 46 entries with those famous names, 25 lay more than a kilometre from the real place. Good enough to ask questions with, and not good enough to send someone there. See [docs/DECISIONS.md](../../docs/DECISIONS.md).

Each row says `learn` or `judge`, by chance. Look at the `learn` half as much as you like to improve the search. The `judge` half gives the marks: never tune anything on it.
