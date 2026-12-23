# Who sees what

One idea: `discoverableItems` holds public copies and nothing else. If a copy is there, everyone may read it. Hiding or deleting something removes the copy.

The rules are in [firestore.rules](../../firestore.rules) and [storage.rules](../../storage.rules). `tests/rules.emulator.test.cjs` tries every row below as a guest, the author, another member, an organizer, a moderator and an admin.

## Reading

| What | Guest | Member | Its owner | Moderator | Admin |
| --- | --- | --- | --- | --- | --- |
| Public copies, one or up to 60 at a time | yes | yes | yes | yes | yes |
| Comments of a public update, up to 50 at a time | yes | yes | yes | yes | yes |
| The switches, `config/public`. The words of public names, `config/words`. How reports ended, `config/numbers` | yes | yes | yes | yes | yes |
| Photos of a public item | yes | yes | yes | yes | yes |
| Uploads | | | | | |
| Sources: updates, comments | | | yes | yes | yes |
| Who liked something | | | their own | | |
| Events and organizations | | | its members | yes | yes |
| Sources of places | | | | yes | yes |
| An account, with the email address | | | yes | | yes |
| Saved items, inbox, blocks, points | | | yes | | |
| Reports, the log of decisions, totals, visits, crashes | | | | yes | yes |
| Everything else | | | | | |

A moderator sees the public name of a person, never the email address. Whoever wrote something that was hidden reads which rule it was, and never who decided or who reported it.

## Writing

Clients write only this. Everything else goes through a [function](API.md).

| What | Who | Limits |
| --- | --- | --- |
| The language of their account | the owner | this field, `en` or `ar` |
| A saved item | the owner | it must be public |
| Marking a notification as read, or deleting it | the owner | |
| An upload | the owner, email confirmed | an image, 10 MB |

## What disappears with what

| When | Then, at once |
| --- | --- |
| Staff hide an update, event, place or comment | its public copy, its comments, its photo |
| An author deletes an update | the same. Erased for good after 30 days |
| Someone is suspended | everything they published, within seconds. It comes back when they are reinstated |
| Someone blocks a person | that person's updates and comments, for the one who blocked. Neither can comment on or like the other |
| Someone turns on "Hide my name" | their name, on everything they published, within seconds |
| Someone deletes their account | everything, usually within minutes. Reports they sent stay, without their name. So do decisions about them, without their words |

A phone that already loaded a photo can keep it for up to an hour. Once an item is hidden, staff cannot see its photo either: look before you hide.

## Rules are not filters

Firestore refuses a whole query when it could return something the rules do not allow. So every list the app asks for has a `limit`, and the rules check it. When a list is refused, compare the two first.

## Change it safely

1. Change the row in the test first, and see it fail.
2. Change the rule. Run `npm run test:backend`.
3. Update the table above.
4. Deploy rules before the code that needs them. `npm run deploy` does it in that order.
