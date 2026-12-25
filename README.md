# Daily Mandarin

**Play Live:** https://0xroshii.github.io/daily-mandarin/

One start page for a short daily practice: [Say It First](https://github.com/0xroshii/say-it-first) (speaking), [Tone Trainer](https://github.com/0xroshii/tone-trainer) (tones) and [Delivery Run](https://github.com/0xroshii/delivery-run) (listening).

- **One button** opens today's first game. When a round ends, the next game is one tap away.
- **Shared missed words.** Miss a word in one game and it comes up more in the others. Right answers clear it.
- **More time?** [Text Back](https://github.com/0xroshii/text-back) (texting) and Graded Stories (listening to short stories) are optional. The day counts as done without them.
- **Private.** Progress is saved only in your browser. The list is shared only between games on the same site and browser.

## Develop
`shared.js` is the shared list. The five game repos carry identical copies, and `tests/play.py` fails if they differ. Keep all six repos side by side, then run `python3 build.py`.

```bash
mkdir -p /tmp/shots; for part in day share extras edge; do uv run --no-project --with playwright python tests/play.py /tmp/shots $part; done
```

## License
[MIT License](LICENSE)
