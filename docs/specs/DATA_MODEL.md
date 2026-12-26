# Data

Where everything is stored. The exact fields of what the app reads are types in [contracts.ts](../../mobile/src/shared/contracts.ts). Who may read each one: [VISIBILITY.md](VISIBILITY.md).

## Public

| Path | What it is | Written by |
| --- | --- | --- |
| `discoverableItems/{kind}_{id}` | The public copy of an update, event or place. `kind` is `update`, `event` or `place`. Everything a card or page shows, plus `searchTokens` | functions, import, nightly repair |
| `discoverableItems/{id}/comments/{commentId}` | The public copy of a comment | `addComment`, `moderate` |
| `config/public` | The switches, the areas people can choose from, the oldest version that still works | `setPublicConfig` |
| `config/words` | Every word in the names of places and events, so that a slip in "starbuks" can be noticed. Read only when a search found nothing | nightly, import |
| `config/numbers` | The open book: what is in the app, and how reports ended in the last 30 days | nightly |

## Sources

| Path | Main fields | Notes |
| --- | --- | --- |
| `posts/{id}` | `userId`, `title`, `text`, `categoryId`, where it was, `imageUrl`, `imageRatio`, `likeCount`, `commentCount`, `version`, `editedAt`, `state` | An update. The id comes from the person and the request id, so a repeated request finds the same one |
| `posts/{id}/comments/{id}` | `userId`, `text`, `state` | |
| `posts/{id}/reactions/{uid}` | `type: "like"` | One document for each person who likes it |
| `events/{id}` | both titles and descriptions, `organizationId`, `startsAt`, `endsAt`, `isPromoted`, `eventStatus`, `version`, `movedAt`, `state` | `movedAt`: the time or place changed after it was published |
| `places/{id}` | `name`, `summary` and `tags` in both languages, `categoryId`, `extraCategoryIds`, `point`, `areaId`, `sources`, `verifiedAt`, `state` | Only the import writes places. What a place was before is in the history of `content/places.csv` |
| `organizations/{id}` | `name`, `memberIds`, `planLevel`, `planStatus`, `verified`, `activeEvents` | `activeEvents` holds the slots: event id and when it ends |

`state` is `published`, `hidden` or `deleted`, and for events also `ended`. `heldByStaff` marks what staff hid, so that nothing else publishes it again.

**Where it was** is always the same set of fields: `areaId`, `point`, `placeId` or null, and `precision`:

| `precision` | What the person chose | `point` is |
| --- | --- | --- |
| `venue` | a place we know | the place. The public copy shows where the place is now, so a corrected pin corrects what was shared there |
| `area` | an area | the middle of the area |
| `pin` | a point on the map | that point, rounded to about 110 metres |

## One person

| Path | What it is |
| --- | --- |
| `users/{uid}` | Name, bio, email, role, language, privacy choices, accepted terms, `status`: `active`, `suspended` or `deleting` |
| `users/{uid}/favorites/{itemId}` | What they saved. The only content the app writes itself |
| `users/{uid}/notifications/{id}` | The inbox: comments, likes, decisions by staff, how a report ended, saved events that moved. Facts, not sentences, so that each reader gets their own language. The kinds are types in [notification.ts](../../mobile/src/types/notification.ts) |
| `users/{uid}/blocks/{uid}` | Who they blocked |
| `users/{uid}/xpEvents/{id}` | What gave them points, once each |

## Staff

| Path | What it is | Kept for |
| --- | --- | --- |
| `reports/{reporter}_{type}_{id}` | One report for each person and thing. Reporting again updates it. `appeal_{decision}`: someone asks for a second look. `status` is `open`, `action_taken`, `corrected`, `dismissed`, or `gone` when the person it was about deleted their account | 180 days after it is closed |
| `moderationActions/{id}` | The log: who did what, which rule, why, before and after. Never changed, except that the words it was about go | the words 180 days, or until the person deletes their account. The rest as long as the law asks (L-01) |
| `stats/current`, `stats/{day}` | Totals, counted every night. One document for each day stays, to see growth | for good |
| `usage/{day}_{0..3}` | Counts of visits. Four documents a day, because one can only be written about once a second | 400 days |
| `crashes/{id}` | One mistake in the app, with a count | 30 days after it last happened |

## Behind the scenes

No client can read these.

| Path | What it is | Kept for |
| --- | --- | --- |
| `operations/{uid}_{requestId}` | The answer to a request, for when it is repeated | 30 days |
| `rateLimits/{uid}_{action}` | Calls in this hour | a day after |
| `photoDrafts/{itemId}_{photoId}` | A photo that is ready but not published yet | one day |
| `summaries/{area}_{category}_{language}` | The last area summary | 30 minutes |
| `budgets/{name}_{day}` | AI summaries and new crashes used today | 7 days |
| `deletionJobs/{uid}`, `deletionReceipts/{hash}` | An account being deleted, and the proof afterwards | receipts stay |

Firestore deletes by itself what has an `expiresAt`. The fields are listed under `ttl` in [firestore.indexes.json](../../firestore.indexes.json).

## Files

| Path | What it is |
| --- | --- |
| `uploads/{uid}/{photoId}` | What a phone sent. Deleted as soon as it is drawn again, and by the nightly job if it never was |
| `photos/{itemId}/{photoId}.webp` | What people see. Readable for exactly as long as `discoverableItems/{itemId}` exists |

## Change a shape

1. Add the field to the type in [contracts.ts](../../mobile/src/shared/contracts.ts), and to `BLANK` and the builder in [publicItems.js](../../functions/src/publicItems.js).
2. `npm run shared:build`. TypeScript now shows every place that needs it.
3. Old documents do not have it. Read it as `value ?? null`, for good: old apps stay on phones.
4. If a copy takes it from a person, a place or an organizer, add it to `LENT` in [maintenance.js](../../functions/src/maintenance.js). Then a change there reaches the copies.
5. The nightly job rebuilds copies that changed in the last two days. `npm run rebuild` does it for all of them.
