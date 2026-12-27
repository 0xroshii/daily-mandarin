# Daily Mandarin · Thai · Greek

**Play Live:** https://0xroshii.github.io/daily-mandarin/

One multi-language hub for eight language games across **Mandarin (`zh-CN`)**, **Thai (`th-TH`)**, and **Greek (`el-GR`)**. Switch languages at the top of the calendar sheet (`中文 Mandarin · ไทย Thai · Ελληνικά Greek`). Each day offers three short stops (about 12–15 minutes): one for speaking and tones/stress, one for vocabulary and arcade practice, and one for real-world context. The five games not scheduled today remain playable in **Bonus rounds**. Completed rounds get a Done stamp; the next scheduled stop is one tap away.

The rotation is deterministic by local calendar day (`Shared.day()`):

| Slot | Mandarin (`zh-CN`) | Thai (`th-TH`) | Greek (`el-GR`) |
| --- | --- | --- | --- |
| Speak & Sound | Say It First / Tone Trainer | Say It First / Tone Trainer (5 tones) | Say It First / Stress & Script |
| Vocab & Arcade | Photo Market / Mandarin Arcade | Photo Market (Thai) / Thai Night Market | Photo Market (Greek) / Greek Taverna |
| Real Context | Delivery Run / Street Talk / Text Back / Graded Stories | Delivery Run (`฿`) / Street Talk / Text Back / Graded Stories | Delivery Run (`€`) / Street Talk / Text Back / Graded Stories |

Progress remains private and strictly isolated per language in your browser: Mandarin keys (`mandarin-shared.v1`, `daily-mandarin.days.v1`, `<game>.v1`) are untouched while Thai and Greek progress live under `:th-TH` and `:el-GR` suffixed keys (and `thm-*` / `gta-*` for the Thai/Greek arcades).

## Develop

Keep all eight game repositories side by side. `shared.js` must stay identical in Daily Mandarin and the five original games (Say It First, Tone Trainer, Delivery Run, Text Back, Graded Stories). Generate `index.html` and the offline hub with:

```bash
python3 build.py
mkdir -p /tmp/shots-hub
for part in day share extras edge; do uv run --no-project --with playwright python tests/play.py /tmp/shots-hub "$part"; done
```

The public hub uses sibling game URLs. The offline `dist/daily-mandarin.html` expects six sibling `<game>.html` files, plus `street-talk-mandarin.html?lang=zh-CN` and `mandarin-photo-match.html`. Both builds embed the eight game icons and calendar vignette from `assets/`. The PNGs are for launchers.

## License
[MIT License](LICENSE)
