# Functions

Everything the app can ask the backend to do. The exact request and answer of each one is a type in [contracts.ts](../../mobile/src/shared/contracts.ts), checked on both sides. The list itself is [endpoints.js](../../functions/src/endpoints.js).

The app calls them through [apiClient.ts](../../mobile/src/repositories/apiClient.ts) and nothing else:

```ts
const { postId } = await callApi('publishPost', { requestId, title, text, categoryId, location });
```

## The list

"Contributes" means: signed in, email confirmed, current terms accepted, not suspended.

| Function | Who | What it does | Each hour |
| --- | --- | --- | --- |
| `bootstrapAccount` | signed in | Creates the account once, fills in what is missing. Safe on every start | |
| `updateProfile` | member | Name, bio, hide my name, leaderboard, accept the terms | 20 |
| `publishPost` | contributes | A new update | 10 |
| `updatePost` | its author | Changes one. Needs the `version` that was loaded | |
| `deletePost` | its author | Gone at once, erased after 30 days | |
| `preparePhoto` | contributes | Makes the public photo from an upload | 20 |
| `addComment` | contributes | | 30 |
| `deleteComment` | its author | | |
| `setReaction` | member | Takes the wanted state, `liked: true` or `false` | 120 |
| `saveEvent` | organizer | Creates an event, or changes one with `eventId` and `version` | 20 |
| `cancelEvent` | organizer, staff | Frees the slot. The page stays and says so. Whoever saved it finds a line in their inbox | |
| `submitReport` | member | An update, comment, event, place or person. `REASONS_FOR` says which reasons fit which | 20 |
| `askAgain` | whoever wrote it, also when suspended | A second look at something staff hid, or at a suspension. Once for each decision | |
| `setBlock` | member | | 60 |
| `moderate` | staff | Hide, correct, restore, dismiss, suspend, reinstate. Always with a reason for the staff, and with one of five rules when someone's words are hidden or they are suspended | |
| `setUserRole` | admin | By email. Never their own | |
| `setOrganization` | admin | By email. Makes an organizer, or changes the plan | |
| `setPublicConfig` | admin | The switches, the launch areas, and the oldest version that still works | |
| `requestAccountDeletion` | member | Needs a sign-in in the last 10 minutes | |
| `exportMyData` | member | Everything about them, as JSON | 3 a day |
| `getLeaderboard` | member | Only people who joined it | |
| `getAreaSummary` | member | A few lines about an area | 30 |
| `recordVisit` | everyone | Adds one to counters from a fixed list. See [usage.ts](../../mobile/src/shared/usage.ts) | |
| `reportCrash` | everyone | What went wrong in the app, without what people typed | |

By themselves: `onUserChanged` (a new name or a suspension reaches everything they published), `onPlaceChanged` and `onOrganizationChanged` (a new name, a corrected pin or a lost check mark reaches every update and event there), `onEventChanged` (tells everyone who saved an event that it moved or was cancelled), `onDeletionRequested`, `sweepEvents` (every hour), `nightly` (03:00 in Qatar).

## Who hears about a decision

`moderate` does all of this in one transaction, or nothing:

| Decision | Whoever wrote it | Whoever reported it | Open reports |
| --- | --- | --- | --- |
| `hide` | which rule, and a way to ask for a second look | "We took it down" | answered |
| `suspend_user` | the same, about the account | "We took action" | every report about that person is answered |
| `correct` | | "We corrected it" | answered |
| `dismiss` | after a second look: "It stays hidden" | "We left it as it is" | answered |
| `restore`, `reinstate_user` | "Everyone can see it again" | | second looks are answered |

Nobody is told who decided, or who reported. The reason in words is for the staff only, in `moderationActions`.

## Sending something twice

A phone loses its connection after the backend did the work but before the answer came. Or the answer takes longer than the app waits: after 15 seconds it asks again, twice at most, and the first answer counts, whichever question it belongs to. So everything that creates something takes a `requestId`:

- Create it with the draft, with `createRequestId()`. Keep it until the call succeeds.
- The same id with the same content returns the first answer. Nothing happens twice.
- The same id with other content is refused with `request_id_reused`.

Everything else takes the wanted state instead of a step, so repeating it is harmless by itself.

## Refusals

A refused call has a reason in `error.details.reason`. `FAILURE_COPY` in [copy.ts](../../mobile/src/i18n/copy.ts) has a sentence for each in both languages, and TypeScript fails the build when one is missing.

| Reason | What happened |
| --- | --- |
| `sign_in_required`, `account_missing`, `email_unverified`, `terms_required` | A step before contributing is missing. The Post tab leads through them |
| `account_suspended`, `account_deleting`, `not_allowed`, `blocked` | This person may not do this |
| `invalid_field` | `details.field` names it, such as `location.placeId` |
| `not_found` | It does not exist, or is hidden. The answer is the same on purpose |
| `rate_limited` | `details.retryAfterSeconds` |
| `stale_version` | Someone changed it since it was loaded |
| `plan_inactive`, `no_event_slots`, `event_ended` | About events |
| `reauth_required` | Ask for the password again |
| `feature_disabled` | Switched off on the staff page |
| `app_check_failed` | Not our app |

An unexpected error is written to the log and leaves as "internal", without details.

## Settings

In `functions/.env.<project-id>`. [.env.example](../../functions/.env.example) explains each one.

| Name | Default | |
| --- | --- | --- |
| `APP_REGION` | `me-central1` | Must match `functionsRegion` in `mobile/env`. The deploy script checks it |
| `REQUIRE_APP_CHECK` | `false` | Turn on after S-04 |
| `ALLOW_UNVERIFIED_EMAIL` | `false` | |
| `SUMMARY_MODEL` | `off` | A model name turns AI summaries on. Without one, summaries are put together from titles |
| `SUMMARY_DAILY_LIMIT` | `200` | |

`OPENAI_API_KEY` is a secret, not a setting: `npx firebase functions:secrets:set OPENAI_API_KEY`.

## Add a function

1. Describe the request and the answer in `ApiContract`, and a limit in `RATE_LIMITS` if people can call it often. Run `npm run shared:build`.
2. Write the handler in the file it belongs to: `async function doThing({data, auth, nowMs})`. Read every field with [validate.js](../../functions/src/validate.js). Do all reads of a transaction before the first write.
3. If it creates something, wrap it in `runOnce`.
4. Add it to [endpoints.js](../../functions/src/endpoints.js).
5. If it changes what is public, read the source, then change it and its copy, all in one transaction, with a builder from [publicItems.js](../../functions/src/publicItems.js). This goes for scheduled jobs and scripts too: with a source read a moment earlier, they could put back what staff just hid.
6. Test it in `tests/api.emulator.test.cjs`: what it does, who is refused, and that twice is the same as once.
