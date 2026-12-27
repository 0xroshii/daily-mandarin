# Daily Mandarin

**Play Live:** https://0xroshii.github.io/daily-mandarin/

One hub for eight Mandarin games. Each day offers three short stops (about 12–15 minutes): one for speaking and tones, one for vocabulary and patterns, and one for real-world context. The five games not scheduled today remain playable in **Bonus rounds**. Completed rounds get a Done stamp; the next scheduled stop is one tap away.

The rotation is deterministic by local calendar day (`Shared.day()`):

| Slot | Choice |
| --- | --- |
| Speak & Tones | even day: Say It First; odd day: Tone Trainer |
| Vocab & Patterns | `floor(day / 2)` even: Photo Market; odd: Mandarin Arcade |
| Real Context | `day % 4`: 0 Delivery Run, 1 Street Talk, 2 Text Back, 3 Graded Stories |

The seven-day strip uses that day's scheduled stops. A day is complete with all three scheduled stops (or any three games), and bonus games can be completed anytime. Progress remains private in your browser: the five original games share missed words through `mandarin-shared.v1`; the hub stores completion pings from the added games in `daily-mandarin.days.v1`, without altering the shared-word data.

Street Talk opens in Mandarin (`zh-CN`) and Photo Market opens Mandarin Snap. The standalone games retain their other languages outside this hub.

## Develop

Keep all eight game repositories side by side. `shared.js` must stay identical in Daily Mandarin and the five original games (Say It First, Tone Trainer, Delivery Run, Text Back, Graded Stories). Generate `index.html` and the offline hub with:

```bash
python3 build.py
mkdir -p /tmp/shots-hub
for part in day share extras edge; do uv run --no-project --with playwright python tests/play.py /tmp/shots-hub "$part"; done
```

The public hub uses sibling game URLs. The offline `dist/daily-mandarin.html` expects six sibling `<game>.html` files, plus `street-talk-mandarin.html?lang=zh-CN` and `mandarin-photo-match.html`, with matching icons in `icons/` (`street-talk-mandarin.png` and `mandarin-photo-match.png` for those two).

## License
[MIT License](LICENSE)
