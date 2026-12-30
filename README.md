# Youlane posters

Draws Instagram posters, posts every 30 minutes (a poster, then that poster as a story), and writes new ones each week from fitness and habit news.

| File | What it is |
|---|---|
| `posters/` | Finished posters, 1080 by 1350 |
| `stories/` | The same posters as stories, 1080 by 1920 |
| `queue.json` | The posting order, words and captions. Move an entry to change its turn |
| `posted.json` | What has been posted. Written by the automation |
| `config.json` | The time between posts, the "coming soon" line and the hashtags used on every post |
| `ACCOUNT.md` | Username ideas, bio and profile picture |

`from` and `until` in `queue.json` keep dated posters, such as New Year, to their dates.

## Post by hand

`npm run post -- --dry` shows the next poster and its caption. Upload that file and paste the caption. Then add it to `posted.json`, for example `"01-hello": {"day": "2026-12-27"}`.

## Turn on automatic posting

1. **Instagram:** switch the account to a professional one (Settings > Account type and tools).
2. **Buffer:** make a free account at buffer.com. Under Channels, connect Instagram with "Connect to Instagram" (Professional). No Facebook page or Meta developer account is needed.
3. **Key:** at publish.buffer.com/settings/api make a key with every permission.
4. Run `./connect.sh`. It signs in to GitHub, checks the key, makes a **public** repository with this folder, and asks before it uploads or posts. The key is kept as the GitHub secret `BUFFER_KEY`.

Each run lines up the next 4 hours in Buffer, so posts go out on time even when GitHub is late. Buffer's free plan allows about 1000 requests in 30 days. Posting every 30 minutes uses about 100 a day, so it lasts about 10 days. After that, slow down or use a paid plan.

**Without Buffer:** a Meta developer app also works. Add its Instagram token as the secret `IG_TOKEN` and leave out `BUFFER_KEY`. The token lasts 60 days; with a `SECRETS_PAT` secret (a GitHub token that may write secrets) it renews itself every Monday.

Never put a token or key in a file here, because the repository is public.

## What runs when

- **Every 30 minutes:** one thing goes out, taking turns: a new poster, then the same poster as a story. That is 48 a day; Instagram's documents give a limit of 50 in one place and 100 in another. GitHub can start late or miss a turn. If something fails, GitHub emails you. When the posters run out it waits for new ones and repeats nothing.
- **To slow down:** raise `everyMinutes` in `config.json`. **To pause:** Actions > Post the next poster or story > Disable workflow, then delete what is waiting in Buffer's queue.
- **Every Sunday morning:** writes up to 7 new posters and opens a pull request. Look at them, then merge to approve. To skip approval, add the repository variable `AUTO_APPROVE` with the value `yes`.

New posters are refused if they use banned words, such as other brands, health claims or "download now". That catches obvious mistakes, not every one, so approval is on by default.

## On launch day

Change `footer` and `captionEnd` in `config.json`, then run `npm install` and `npm run render`.

## Checks

`npm test`

## Illustrated posters

Posters with `"layout": "scene"` use a full picture from `scripts/scenes.mjs`: castle, potions, candles, rooftop, squad, origin, pixel, orbit, glass or sunrise. The art is original. Film, book and comic names, characters and logos are refused by `npm test` and `npm run render`.
