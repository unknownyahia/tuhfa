# Screens

The look was designed first, on a canvas: [Tuhfa app design](https://claude.ai/artifact/QV2sZEYmgcLqtx1EnwByLi). It has seven pages: Phone, الهاتف, Night, Web, Being open, States, and Style guide. The code follows it. Where they differ, the code is newer.

## Which file draws what

| Page | Address on the web | File in `mobile/src/features` | Board |
| --- | --- | --- | --- |
| Welcome, browsers only | `/` | `landing/LandingScreen.web.tsx` | Landing |
| Home | `/home` | `home/HomeScreen.tsx`, `home/Bay.tsx` | Home |
| Explore, list and map | `/explore?text=…&areaId=…` | `explore/ExploreScreen.tsx`, `map/` | Explore; Nothing found, so it tried again; Why this order? |
| A place | `/places/{id}` | `item/PlaceScreen.tsx` | Place |
| An update, with its comments | `/updates/{id}` | `item/UpdateScreen.tsx`, `item/comments.tsx` | Update |
| An event | `/events/{id}` | `item/EventScreen.tsx` | Event |
| Post | `/post` | `compose/PostScreen.tsx` | Post |
| Profile: saved, inbox, why something was hidden | `/profile` | `account/ProfileScreen.tsx`, `account/Inbox.tsx`, `account/DecisionSheet.tsx` | Profile; What we decided, told; Why we hid it |
| Account and privacy | `/settings` | `account/SettingsScreen.tsx` and its neighbours | Account and privacy |
| Sign in, join | `/sign-in`, `/register` | `account/LoginScreen.tsx`, `account/RegisterScreen.tsx` | Sign in |
| Organizer | `/organizer` | `organizer/OrganizerScreen.tsx` | Organizer |
| Staff | `/staff` | `staff/StaffScreen.tsx` | Staff, open reports; Staff, decisions and goals |
| How it works | `/how-it-works` | `about/HowItWorksScreen.tsx` | How it works |
| A version that is too old | in place of any page | `about/OutdatedScreen.tsx` | |

The staff page also has crashes, switches and the team, which came after the canvas.

**What the page says has to be true.** "How it works" shows the points from `POINTS` in [ranking.ts](../../mobile/src/shared/ranking.ts), the rules from `CONTENT_RULES`, and numbers from `config/numbers`. Its sentences are promises: change them together with the code behind them.

## The look

Everything is in [theme.ts](../../mobile/src/ui/theme.ts). Use the names, never a colour code.

| Name | Colour by day | For |
| --- | --- | --- |
| `accent`, `fill` | bougainvillea | the one main thing to press, and what is yours |
| `sea` | Gulf water | places and position |
| `karak` | tea with milk | time |
| `sidra` | the tree | checked, and private |
| `ink`, `ink2`, `ink3` | | text: names, reading, small print |
| `ground`, `shell`, `line` | | the page, quiet boxes on it, lines |

- **Type.** Kufam for names and headings, IBM Plex Sans Arabic for everything else. Both were drawn for Arabic and Latin together. `<T kind="…">` knows the sizes.
- **Both names.** A place shows its English and its Arabic name, facing each other. The reader's own language comes first and larger.
- **The ring.** The ring around someone's letter empties over 24 hours. A full ring means "just now".
- **The bay.** The picture on Home shows the light in Doha at this moment: dawn, day, dusk, night.
- **Night.** Follows the setting of the phone.

## Rules that keep it good

- **Text goes through `T`, words through `copy.ts`.** A string in a screen fails the lint or a reader.
- **What people wrote** gets `dir="own"`: it reads in its own direction, also inside the other language. **A name among our words** gets `dir="name"`.
- **Sides are `start` and `end`,** never left and right. Icons that point somewhere turn around by themselves.
- **At least 44 by 44** for everything a finger presses.
- **A button says what a press does now**: "Remove from saved: Souq Waqif", not "Saved".
- **Every page has four more states:** loading, empty, offline, gone. [States.tsx](../../mobile/src/ui/States.tsx) and [Notice.tsx](../../mobile/src/ui/Notice.tsx) have them.
- **Wide from 900 pixels.** Below it, tabs at the bottom. From it, a bar on top and columns. `useLayout()` says which.
- **Words on a picture** need a shade behind them. `Bay` brings its own. **A white sign** gets `GLASS` from the theme.
- **The upper corners of a picture stay calm.** On phones the clock and the battery stand there, and under them a button. The sun and the moon stand lower.
- **Every page stands in `Frame`,** which keeps the phone's clock readable. A page that opens with a picture says how high it is: `pictureHeight`.
- **With the largest letters** a row becomes two: `flexWrap`, and no fixed heights around text.
- **A drawing with gradients** takes its ids from `useSvgId()`. Two drawings with the same id break each other in browsers.

## Check a change

```sh
npm run local                       # look at it: both languages, light and dark, 390 and 1280 wide
npm run test:web:accessibility      # every page, in four looks
npm run test:app                    # every page of the phone apps
```

The accessibility test finds missing names, wrong roles and low contrast, also on the pictures. It does not hear what a screen reader says. That needs a person and a phone: task P-02.
